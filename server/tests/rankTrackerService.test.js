import test from "node:test";
import assert from "node:assert/strict";
import {
    buildRankResult,
    mapGoogleOrganicResults,
    rankTracker,
} from "../services/rankTrackerService.js";

function createBrowserHarness({ resultsByPage, blocked = false, pageTitle = "Google Search", redirectUrl } = {}) {
    const visitedUrls = [];
    let reloadCount = 0;
    const page = {
        currentUrl: "https://www.google.com/",
        setDefaultNavigationTimeout() {},
        async goto(url) {
            this.currentUrl = redirectUrl || (blocked ? "https://www.google.com/sorry/index" : url);
            visitedUrls.push(url);
        },
        url() {
            return this.currentUrl;
        },
        async title() {
            return pageTitle;
        },
        locator() {
            return { first: () => ({ count: async () => 0 }) };
        },
        getByRole() {
            return { first: () => ({ count: async () => 0 }) };
        },
        async waitForSelector() {},
        async waitForTimeout() {},
        async reload() {
            reloadCount += 1;
        },
    };
    let closed = false;
    const browser = {
        contexts: () => [{
            pages: () => [page],
            newPage: async () => page,
        }],
        close: async () => {
            closed = true;
        },
    };

    return {
        visitedUrls,
        get reloadCount() {
            return reloadCount;
        },
        get closed() {
            return closed;
        },
        dependencies: {
            environment: {
                BROWSERBASE_API_KEY: "test-browserbase-key",
                GOOGLE_SEARCH_COUNTRY: "in",
                GOOGLE_SEARCH_LANGUAGE: "en",
            },
            createBrowserbase: (apiKey) => {
                assert.equal(apiKey, "test-browserbase-key");
                return { sessions: { create: async () => ({ connectUrl: "wss://browserbase.test" }) } };
            },
            chromium: { connectOverCDP: async () => browser },
            extractResults: async (_page, pageIndex) => resultsByPage[pageIndex] || [],
            fetchImpl: async () => {
                throw new Error("Direct result URLs should not need redirect resolution");
            },
        },
    };
}

test("maps organic result URLs, domains and positions", () => {
    assert.deepEqual(
        mapGoogleOrganicResults([
            { url: "https://www.react.dev/learn", title: "React Learn", snippet: "Docs" },
            { url: "https://www.google.com/search?q=other", title: "Google", snippet: "" },
            { url: "javascript:void(0)", title: "Invalid", snippet: "" },
        ]),
        [{
            position: 1,
            url: "https://www.react.dev/learn",
            domain: "react.dev",
            title: "React Learn",
            snippet: "Docs",
        }],
    );
});

test("maps a Browserbase Google search to the target rank", async () => {
    const harness = createBrowserHarness({
        resultsByPage: [[
            { url: "https://example.com/", title: "Example", snippet: "" },
            { url: "https://greatstack.dev/projects", title: "GreatStack projects", snippet: "Full stack projects" },
        ]],
    });
    const result = await rankTracker(" full stack project ", "https://www.greatstack.dev/path", harness.dependencies);

    assert.equal(result.success, true);
    assert.equal(result.data.keyword, "full stack project");
    assert.equal(result.data.position, 2);
    assert.equal(result.data.page, 1);
    assert.equal(result.data.totalResultsScanned, 2);
    assert.match(harness.visitedUrls[0], /q=full\+stack\+project/);
    assert.match(harness.visitedUrls[0], /gl=in/);
    assert.equal(harness.closed, true);
});

test("continues through result pages while preserving organic positions", async () => {
    const firstPage = Array.from({ length: 10 }, (_, index) => ({
        url: `https://site${index}.example/`,
        title: `Result ${index + 1}`,
        snippet: "",
    }));
    const harness = createBrowserHarness({
        resultsByPage: [
            firstPage,
            [{ url: "https://target.example/page", title: "Target", snippet: "" }],
        ],
    });
    const result = await rankTracker("target keyword", "target.example", harness.dependencies);

    assert.equal(result.success, true);
    assert.equal(result.data.position, 11);
    assert.equal(result.data.page, 2);
    assert.equal(result.data.totalResultsScanned, 11);
    assert.equal(harness.visitedUrls.length, 2);
    assert.match(harness.visitedUrls[1], /start=10/);
});

test("returns a clear error when Browserbase's Google request is blocked", async () => {
    const harness = createBrowserHarness({ resultsByPage: [], blocked: true });
    const result = await rankTracker("react", "react.dev", harness.dependencies);

    assert.equal(result.success, false);
    assert.match(result.error, /Google blocked this Browserbase search/);
    assert.equal(harness.closed, true);
});

test("fails fast with a clear error when Google shows a sign-in wall", async () => {
    const harness = createBrowserHarness({
        resultsByPage: [],
        pageTitle: "Sign in to continue—Google Search",
    });
    const result = await rankTracker("job portal", "unstop.com", harness.dependencies);

    assert.equal(result.success, false);
    assert.match(result.error, /Google required sign-in/);
    assert.equal(harness.reloadCount, 0);
    assert.equal(harness.closed, true);
});

test("requires SERP_API_KEY or BROWSERBASE_API_KEY", async () => {
    const result = await rankTracker("react", "react.dev", {
        environment: {},
    });

    assert.equal(result.success, false);
    assert.match(result.error, /SERP_API_KEY.*BROWSERBASE_API_KEY/i);
});

test("uses SerpApi when SERP_API_KEY is configured and stops once domain is found", async () => {
    const requestedUrls = [];
    const result = await rankTracker("job portal", "unstop.com", {
        environment: {
            SERP_API_KEY: "test-serp-key",
            BROWSERBASE_API_KEY: "should-not-be-used",
            GOOGLE_SEARCH_COUNTRY: "in",
            GOOGLE_SEARCH_LANGUAGE: "en",
        },
        createBrowserbase: () => {
            throw new Error("Browserbase should not be called when SERP_API_KEY is set");
        },
        fetchImpl: async (url) => {
            requestedUrls.push(url);
            return {
                ok: true,
                status: 200,
                json: async () => ({
                    organic_results: [
                        { link: "https://www.naukri.com/", title: "Naukri", snippet: "Jobs in India" },
                        { link: "https://unstop.com/job-portal", title: "Unstop Job Portal", snippet: "Find jobs" },
                    ],
                    serpapi_pagination: { next: "https://serpapi.com/search.json?start=10" },
                }),
            };
        },
    });

    assert.equal(result.success, true);
    assert.equal(requestedUrls.length, 1);
    assert.match(requestedUrls[0], /serpapi\.com\/search\.json/);
    assert.match(requestedUrls[0], /api_key=test-serp-key/);
    assert.match(requestedUrls[0], /gl=in/);
    assert.equal(result.data.position, 2);
    assert.equal(result.data.page, 1);
    assert.equal(result.data.maxResults, 30);
    assert.equal(result.data.competitors.length, 1);
});

test("paginates SerpApi results until target domain is found or pagination ends", async () => {
    const requestedUrls = [];
    const pages = [
        {
            organic_results: Array.from({ length: 10 }, (_, index) => ({
                link: `https://site${index}.example/`,
                title: `Site ${index}`,
                snippet: "",
            })),
            serpapi_pagination: { next: "https://serpapi.com/search.json?start=10" },
        },
        {
            organic_results: [
                { link: "https://unstop.com/job-portal", title: "Unstop", snippet: "Jobs" },
            ],
        },
    ];

    const result = await rankTracker("job portal", "unstop.com", {
        environment: {
            SERPAPI_KEY: "alias-serp-key",
            GOOGLE_SEARCH_COUNTRY: "in",
            GOOGLE_SEARCH_LANGUAGE: "en",
        },
        fetchImpl: async (url) => {
            requestedUrls.push(url);
            const page = pages[requestedUrls.length - 1];
            return { ok: true, status: 200, json: async () => page };
        },
    });

    assert.equal(result.success, true);
    assert.equal(requestedUrls.length, 2);
    assert.match(requestedUrls[1], /start=10/);
    assert.equal(result.data.position, 11);
    assert.equal(result.data.page, 2);
});

test("returns a clear error when SerpApi responds with an error", async () => {
    const result = await rankTracker("job portal", "unstop.com", {
        environment: { SERP_API_KEY: "bad-key" },
        fetchImpl: async () => ({
            ok: false,
            status: 401,
            json: async () => ({ error: "Invalid API key." }),
        }),
    });

    assert.equal(result.success, false);
    assert.match(result.error, /SerpApi search failed: Invalid API key\./);
});

test("matches target domains and reports successful missing ranks", () => {
    const result = buildRankResult(
        '" React docs "',
        "https://www.react.dev",
        [{
            position: 1,
            domain: "example.com",
            url: "https://example.com",
            title: "Example",
            snippet: "",
        }],
        "in",
        "en",
    );

    assert.equal(result.keyword, "react docs");
    assert.equal(result.targetDomain, "react.dev");
    assert.equal(result.position, null);
    assert.equal(result.page, null);
    assert.equal(result.totalResultsScanned, 1);
});
