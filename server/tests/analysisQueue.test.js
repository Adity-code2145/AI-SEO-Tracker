import test from "node:test";
import assert from "node:assert/strict";
import { isRedisEnabled } from "../config/redis.js";
import { enqueueAnalysis } from "../queues/analysisQueue.js";

test("isRedisEnabled returns false when REDIS_URL is not set", () => {
    const prev = process.env.REDIS_URL;
    delete process.env.REDIS_URL;
    try {
        assert.equal(isRedisEnabled(), false);
    } finally {
        if (prev !== undefined) process.env.REDIS_URL = prev;
    }
});

test("enqueueAnalysis returns false when no queue is configured", async () => {
    const result = await enqueueAnalysis("507f1f77bcf86cd799439011", null);
    assert.equal(result, false);
});

test("enqueueAnalysis adds job with analysisId as jobId when queue is provided", async () => {
    let captured = null;
    const fakeQueue = {
        async add(name, data, opts) {
            captured = { name, data, opts };
        },
    };

    const result = await enqueueAnalysis("507f1f77bcf86cd799439011", fakeQueue);
    assert.equal(result, true);
    assert.deepEqual(captured, {
        name: "run-analysis",
        data: { analysisId: "507f1f77bcf86cd799439011" },
        opts: { jobId: "507f1f77bcf86cd799439011" },
    });
});
