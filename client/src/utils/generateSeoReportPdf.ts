export interface SeoReportPdfData {
    _id: string;
    url: string;
    overallScore: number;
    createdAt: string;
    loadTime: number;
    pageSize: number;
    wordCount: number;
    categories: {
        seo: number;
        performance: number;
        accessibility: number;
        bestPractices: number;
    };
    issues: {
        severity: string;
        category: string;
        message: string;
        recommendation: string;
    }[];
    aiSummary?: string;
    aiRecommendations?: string[];
    aiKeywordSuggestions?: string[];
}

type RgbColor = [number, number, number];

const PAGE_MARGIN_X = 14;
const PAGE_TOP_Y = 16;
const PAGE_BOTTOM_MARGIN = 18;

const COLORS = {
    brand: [15, 23, 42] as RgbColor,
    accent: [16, 185, 129] as RgbColor,
    text: [30, 41, 59] as RgbColor,
    muted: [100, 116, 139] as RgbColor,
    border: [226, 232, 240] as RgbColor,
    surface: [248, 250, 252] as RgbColor,
    white: [255, 255, 255] as RgbColor,
    good: [16, 185, 129] as RgbColor,
    goodBg: [236, 253, 245] as RgbColor,
    medium: [217, 119, 6] as RgbColor,
    mediumBg: [255, 251, 235] as RgbColor,
    poor: [220, 38, 38] as RgbColor,
    poorBg: [254, 242, 242] as RgbColor,
    info: [37, 99, 235] as RgbColor,
    infoBg: [239, 246, 255] as RgbColor,
};

function sanitizePdfText(value: unknown): string {
    return String(value ?? "")
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u2013\u2014]/g, "-")
        .replace(/\u2026/g, "...")
        .replace(/\u00A0/g, " ")
        .replace(/[^\x20-\x7E\xA1-\xFF\n]/g, "")
        .replace(/\s+\n/g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

function getScorePalette(score: number): { fg: RgbColor; bg: RgbColor; label: string } {
    if (score >= 80) return { fg: COLORS.good, bg: COLORS.goodBg, label: "Good" };
    if (score >= 50) return { fg: COLORS.medium, bg: COLORS.mediumBg, label: "Needs Work" };
    return { fg: COLORS.poor, bg: COLORS.poorBg, label: "Poor" };
}

function getSeverityStyle(severity: string): { fg: RgbColor; bg: RgbColor; rank: number; label: string } {
    const normalized = severity.toLowerCase();
    if (normalized === "critical") return { fg: COLORS.poor, bg: COLORS.poorBg, rank: 0, label: "CRITICAL" };
    if (normalized === "warning") return { fg: COLORS.medium, bg: COLORS.mediumBg, rank: 1, label: "WARNING" };
    return { fg: COLORS.info, bg: COLORS.infoBg, rank: 2, label: "INFO" };
}

function buildSafeFilename(url: string, createdAt: string): string {
    let host: string;
    try {
        host = new URL(url).hostname;
    } catch {
        host = url;
    }
    const cleanHost = host.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "website";
    const parsedDate = new Date(createdAt);
    const dateStamp = Number.isNaN(parsedDate.getTime())
        ? new Date().toISOString().slice(0, 10)
        : parsedDate.toISOString().slice(0, 10);
    return `rank-pilot-seo-report-${cleanHost}-${dateStamp}.pdf`;
}

export async function generateSeoReportPdf(report: SeoReportPdfData): Promise<string> {
    const { jsPDF } = await import("jspdf");

    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
        compress: true,
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const contentWidth = pageWidth - PAGE_MARGIN_X * 2;
    const maxY = pageHeight - PAGE_BOTTOM_MARGIN;

    let y = PAGE_TOP_Y;

    const addNewPage = () => {
        doc.addPage();
        y = PAGE_TOP_Y;
    };

    const ensureSpace = (neededHeight: number) => {
        if (y + neededHeight > maxY) {
            addNewPage();
        }
    };

    const drawSectionHeading = (title: string, subtitle?: string) => {
        ensureSpace(subtitle ? 15 : 11);
        doc.setFillColor(...COLORS.accent);
        doc.rect(PAGE_MARGIN_X, y - 3.5, 2.2, 5.5, "F");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(12.5);
        doc.setTextColor(...COLORS.brand);
        doc.text(sanitizePdfText(title), PAGE_MARGIN_X + 5, y + 0.5);

        if (subtitle) {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(8.5);
            doc.setTextColor(...COLORS.muted);
            doc.text(sanitizePdfText(subtitle), pageWidth - PAGE_MARGIN_X, y + 0.5, { align: "right" });
        }

        y += 3.5;
        doc.setDrawColor(...COLORS.border);
        doc.setLineWidth(0.3);
        doc.line(PAGE_MARGIN_X, y, pageWidth - PAGE_MARGIN_X, y);
        y += 6;
    };

    const writeWrappedText = (
        text: string,
        x: number,
        width: number,
        options: { fontSize?: number; lineHeight?: number; style?: "normal" | "bold"; color?: RgbColor } = {},
    ) => {
        const fontSize = options.fontSize ?? 9.5;
        const lineHeight = options.lineHeight ?? 4.6;
        doc.setFont("helvetica", options.style ?? "normal");
        doc.setFontSize(fontSize);
        doc.setTextColor(...(options.color ?? COLORS.text));

        const lines = doc.splitTextToSize(sanitizePdfText(text), width) as string[];
        for (const line of lines) {
            ensureSpace(lineHeight + 1);
            doc.text(line, x, y);
            y += lineHeight;
        }
    };

    // Header Banner
    const cleanUrl = sanitizePdfText(report.url);
    const urlLines = doc.setFont("helvetica", "normal").setFontSize(9).splitTextToSize(cleanUrl, contentWidth - 16) as string[];
    const parsedDate = new Date(report.createdAt);
    const auditDate = Number.isNaN(parsedDate.getTime())
        ? "Unknown date"
        : parsedDate.toLocaleString(undefined, {
              year: "numeric",
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
          });

    const headerHeight = 24 + Math.max(1, urlLines.length) * 4.5 + 7;
    doc.setFillColor(...COLORS.brand);
    doc.rect(0, 0, pageWidth, headerHeight, "F");
    doc.setFillColor(...COLORS.accent);
    doc.rect(0, headerHeight, pageWidth, 1.5, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...COLORS.accent);
    doc.text("RANK PILOT  |  SEO AUDIT REPORT", PAGE_MARGIN_X, 11);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(...COLORS.white);
    let hostname: string;
    try {
        hostname = new URL(report.url).hostname;
    } catch {
        hostname = report.url;
    }
    doc.text(sanitizePdfText(hostname), PAGE_MARGIN_X, 20);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(203, 213, 225);
    let headerY = 26;
    for (const line of urlLines) {
        doc.text(line, PAGE_MARGIN_X, headerY);
        headerY += 4.3;
    }

    doc.setFontSize(8.2);
    doc.setTextColor(148, 163, 184);
    doc.text(sanitizePdfText(`Audit Date: ${auditDate}    |    Report ID: ${report._id}`), PAGE_MARGIN_X, headerY + 2);

    y = headerHeight + 10;

    // Overall & Category Scores
    drawSectionHeading("Audit Score Summary", "Weighted 0-100 scale");

    const overall = Number.isFinite(report.overallScore) ? Math.round(report.overallScore) : 0;
    const overallPalette = getScorePalette(overall);
    const overallCardWidth = 42;
    const cardHeight = 28;

    doc.setFillColor(...overallPalette.bg);
    doc.setDrawColor(...overallPalette.fg);
    doc.setLineWidth(0.5);
    doc.roundedRect(PAGE_MARGIN_X, y, overallCardWidth, cardHeight, 3, 3, "FD");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...COLORS.muted);
    doc.text("OVERALL SCORE", PAGE_MARGIN_X + overallCardWidth / 2, y + 7, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(...overallPalette.fg);
    doc.text(String(overall), PAGE_MARGIN_X + overallCardWidth / 2, y + 17.5, { align: "center" });

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text(overallPalette.label.toUpperCase(), PAGE_MARGIN_X + overallCardWidth / 2, y + 23.5, { align: "center" });

    const categories = report.categories || { seo: 0, performance: 0, accessibility: 0, bestPractices: 0 };
    const catList = [
        { label: "SEO", value: categories.seo },
        { label: "Performance", value: categories.performance },
        { label: "Accessibility", value: categories.accessibility },
        { label: "Best Practices", value: categories.bestPractices },
    ];

    const catGap = 3.5;
    const catAreaX = PAGE_MARGIN_X + overallCardWidth + 5;
    const catAreaWidth = contentWidth - overallCardWidth - 5;
    const catWidth = (catAreaWidth - catGap) / 2;
    const catHeight = (cardHeight - catGap) / 2;

    catList.forEach((cat, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const cx = catAreaX + col * (catWidth + catGap);
        const cy = y + row * (catHeight + catGap);
        const scoreVal = Number.isFinite(cat.value) ? Math.round(cat.value) : 0;
        const palette = getScorePalette(scoreVal);

        doc.setFillColor(...COLORS.surface);
        doc.setDrawColor(...COLORS.border);
        doc.setLineWidth(0.3);
        doc.roundedRect(cx, cy, catWidth, catHeight, 2.5, 2.5, "FD");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(...COLORS.text);
        doc.text(cat.label, cx + 4, cy + 5.5);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(...palette.fg);
        doc.text(`${scoreVal}/100`, cx + catWidth - 4, cy + 5.5, { align: "right" });

        // Progress bar
        const barX = cx + 4;
        const barY = cy + 8.5;
        const barW = catWidth - 8;
        doc.setFillColor(...COLORS.border);
        doc.roundedRect(barX, barY, barW, 2, 1, 1, "F");
        if (scoreVal > 0) {
            const fillW = Math.max(2, (Math.min(100, scoreVal) / 100) * barW);
            doc.setFillColor(...palette.fg);
            doc.roundedRect(barX, barY, fillW, 2, 1, 1, "F");
        }
    });

    y += cardHeight + 6;

    // Key Technical Metrics Strip
    const metrics = [
        { label: "Response Time", value: `${Math.round(report.loadTime || 0)} ms` },
        { label: "Document Size", value: `${Math.round((report.pageSize || 0) / 1024)} KB` },
        { label: "Word Count", value: `${(report.wordCount || 0).toLocaleString()} words` },
    ];
    const metricGap = 4;
    const metricWidth = (contentWidth - metricGap * 2) / 3;
    const metricHeight = 14;

    metrics.forEach((metric, idx) => {
        const mx = PAGE_MARGIN_X + idx * (metricWidth + metricGap);
        doc.setFillColor(...COLORS.surface);
        doc.setDrawColor(...COLORS.border);
        doc.setLineWidth(0.25);
        doc.roundedRect(mx, y, metricWidth, metricHeight, 2, 2, "FD");

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(...COLORS.muted);
        doc.text(metric.label.toUpperCase(), mx + metricWidth / 2, y + 5, { align: "center" });

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10.5);
        doc.setTextColor(...COLORS.brand);
        doc.text(metric.value, mx + metricWidth / 2, y + 10.8, { align: "center" });
    });

    y += metricHeight + 10;

    // Issues Section
    const sortedIssues = [...(report.issues || [])].sort(
        (a, b) => getSeverityStyle(a.severity).rank - getSeverityStyle(b.severity).rank,
    );
    const criticalCount = sortedIssues.filter((i) => i.severity?.toLowerCase() === "critical").length;
    const warningCount = sortedIssues.filter((i) => i.severity?.toLowerCase() === "warning").length;
    const infoCount = sortedIssues.filter((i) => !["critical", "warning"].includes(i.severity?.toLowerCase())).length;

    const issueSummary =
        sortedIssues.length > 0
            ? `${sortedIssues.length} total (${criticalCount} critical, ${warningCount} warning, ${infoCount} info)`
            : "0 issues found";

    drawSectionHeading("Detected Issues & Fixes", issueSummary);

    if (sortedIssues.length === 0) {
        ensureSpace(16);
        doc.setFillColor(...COLORS.goodBg);
        doc.setDrawColor(...COLORS.good);
        doc.setLineWidth(0.3);
        doc.roundedRect(PAGE_MARGIN_X, y, contentWidth, 12, 2, 2, "FD");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(...COLORS.good);
        doc.text("No SEO issues were detected in this audit.", PAGE_MARGIN_X + 5, y + 7.5);
        y += 19;
    } else {
        for (const issue of sortedIssues) {
            const style = getSeverityStyle(issue.severity || "info");
            const innerX = PAGE_MARGIN_X + 6;
            const innerW = contentWidth - 10;

            const messageText = sanitizePdfText(issue.message || "Issue detected");
            const recText = sanitizePdfText(issue.recommendation || "");
            const categoryText = sanitizePdfText(issue.category || "General").toUpperCase();

            doc.setFont("helvetica", "bold").setFontSize(9.5);
            const msgLines = doc.splitTextToSize(messageText, innerW) as string[];
            doc.setFont("helvetica", "normal").setFontSize(8.5);
            const recLines = recText ? (doc.splitTextToSize(`Recommendation: ${recText}`, innerW) as string[]) : [];

            const estimatedHeight = 9 + msgLines.length * 4.4 + (recLines.length ? recLines.length * 4.0 + 2 : 0) + 4;

            if (estimatedHeight <= maxY - PAGE_TOP_Y) {
                ensureSpace(estimatedHeight);
                doc.setFillColor(...COLORS.surface);
                doc.setDrawColor(...COLORS.border);
                doc.setLineWidth(0.25);
                doc.roundedRect(PAGE_MARGIN_X, y, contentWidth, estimatedHeight, 2, 2, "FD");

                doc.setFillColor(...style.fg);
                doc.rect(PAGE_MARGIN_X, y, 2.2, estimatedHeight, "F");

                doc.setFont("helvetica", "bold");
                doc.setFontSize(7.2);
                doc.setTextColor(...style.fg);
                doc.text(`${style.label}  |  ${categoryText}`, innerX, y + 5.5);

                let textY = y + 10.5;
                doc.setFont("helvetica", "bold");
                doc.setFontSize(9.5);
                doc.setTextColor(...COLORS.brand);
                for (const line of msgLines) {
                    doc.text(line, innerX, textY);
                    textY += 4.4;
                }

                if (recLines.length > 0) {
                    textY += 1;
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(8.5);
                    doc.setTextColor(...COLORS.muted);
                    for (const line of recLines) {
                        doc.text(line, innerX, textY);
                        textY += 4.0;
                    }
                }

                y += estimatedHeight + 4;
            } else {
                // Ultra-long issue fallback: stream line-by-line across pages
                ensureSpace(12);
                doc.setFont("helvetica", "bold");
                doc.setFontSize(7.5);
                doc.setTextColor(...style.fg);
                doc.text(`${style.label}  |  ${categoryText}`, PAGE_MARGIN_X + 2, y);
                y += 4.5;
                writeWrappedText(messageText, PAGE_MARGIN_X + 2, contentWidth - 4, {
                    fontSize: 9.5,
                    lineHeight: 4.5,
                    style: "bold",
                    color: COLORS.brand,
                });
                if (recText) {
                    writeWrappedText(`Recommendation: ${recText}`, PAGE_MARGIN_X + 2, contentWidth - 4, {
                        fontSize: 8.5,
                        lineHeight: 4.2,
                        color: COLORS.muted,
                    });
                }
                y += 3;
                doc.setDrawColor(...COLORS.border);
                doc.line(PAGE_MARGIN_X, y, pageWidth - PAGE_MARGIN_X, y);
                y += 5;
            }
        }
        y += 4;
    }

    // AI Insights Section (only if generated)
    const aiSummary = sanitizePdfText(report.aiSummary || "");
    const aiRecs = (report.aiRecommendations || []).map(sanitizePdfText).filter(Boolean);
    const aiKeywords = (report.aiKeywordSuggestions || []).map(sanitizePdfText).filter(Boolean);
    const hasAiInsights = Boolean(aiSummary || aiRecs.length > 0 || aiKeywords.length > 0);

    if (hasAiInsights) {
        drawSectionHeading("AI Insights", "Powered by Gemini");

        if (aiSummary) {
            doc.setFont("helvetica", "normal").setFontSize(9.2);
            const summaryLines = doc.splitTextToSize(aiSummary, contentWidth - 10) as string[];
            const boxHeight = 10 + summaryLines.length * 4.5 + 3;

            if (boxHeight <= maxY - PAGE_TOP_Y) {
                ensureSpace(boxHeight);
                doc.setFillColor(...COLORS.goodBg);
                doc.setDrawColor(...COLORS.accent);
                doc.setLineWidth(0.35);
                doc.roundedRect(PAGE_MARGIN_X, y, contentWidth, boxHeight, 2.5, 2.5, "FD");

                doc.setFont("helvetica", "bold");
                doc.setFontSize(8.2);
                doc.setTextColor(...COLORS.accent);
                doc.text("EXECUTIVE SUMMARY", PAGE_MARGIN_X + 5, y + 6);

                let textY = y + 11;
                doc.setFont("helvetica", "normal");
                doc.setFontSize(9.2);
                doc.setTextColor(...COLORS.text);
                for (const line of summaryLines) {
                    doc.text(line, PAGE_MARGIN_X + 5, textY);
                    textY += 4.5;
                }
                y += boxHeight + 6;
            } else {
                writeWrappedText("EXECUTIVE SUMMARY", PAGE_MARGIN_X, contentWidth, {
                    fontSize: 8.2,
                    lineHeight: 4.5,
                    style: "bold",
                    color: COLORS.accent,
                });
                writeWrappedText(aiSummary, PAGE_MARGIN_X, contentWidth, {
                    fontSize: 9.2,
                    lineHeight: 4.6,
                    color: COLORS.text,
                });
                y += 4;
            }
        }

        if (aiRecs.length > 0) {
            ensureSpace(10);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(9.5);
            doc.setTextColor(...COLORS.brand);
            doc.text("Smart Recommendations", PAGE_MARGIN_X, y);
            y += 5;

            aiRecs.forEach((rec, index) => {
                const label = `${index + 1}.`;
                const textX = PAGE_MARGIN_X + 7;
                const textW = contentWidth - 7;
                doc.setFont("helvetica", "normal").setFontSize(9);
                const lines = doc.splitTextToSize(rec, textW) as string[];
                const firstLineHeight = 4.5;
                ensureSpace(firstLineHeight + 1);
                doc.setFont("helvetica", "bold");
                doc.setTextColor(...COLORS.accent);
                doc.text(label, PAGE_MARGIN_X + 1, y);
                doc.setFont("helvetica", "normal");
                doc.setTextColor(...COLORS.text);
                lines.forEach((line, lineIdx) => {
                    if (lineIdx > 0) ensureSpace(firstLineHeight + 1);
                    doc.text(line, textX, y);
                    y += firstLineHeight;
                });
                y += 1.8;
            });
            y += 3;
        }

        if (aiKeywords.length > 0) {
            ensureSpace(14);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(9.5);
            doc.setTextColor(...COLORS.brand);
            doc.text("Keyword Opportunities", PAGE_MARGIN_X, y);
            y += 5.5;

            let chipX = PAGE_MARGIN_X;
            const chipHeight = 6.5;
            const chipGap = 2.5;
            doc.setFont("helvetica", "normal").setFontSize(8.2);

            for (const keyword of aiKeywords) {
                const lines = doc.splitTextToSize(keyword, contentWidth - 6) as string[];
                if (lines.length > 1) {
                    y += chipX > PAGE_MARGIN_X ? chipHeight + chipGap : 0;
                    chipX = PAGE_MARGIN_X;
                    writeWrappedText(`- ${keyword}`, PAGE_MARGIN_X, contentWidth, {
                        fontSize: 8.5,
                        lineHeight: 4.3,
                        color: COLORS.text,
                    });
                    continue;
                }

                const chipWidth = Math.min(contentWidth, doc.getTextWidth(keyword) + 6);
                if (chipX + chipWidth > pageWidth - PAGE_MARGIN_X) {
                    chipX = PAGE_MARGIN_X;
                    y += chipHeight + chipGap;
                }
                ensureSpace(chipHeight + 2);
                doc.setFillColor(...COLORS.infoBg);
                doc.setDrawColor(...COLORS.border);
                doc.setLineWidth(0.25);
                doc.roundedRect(chipX, y - 4.3, chipWidth, chipHeight, 2, 2, "FD");
                doc.setTextColor(...COLORS.info);
                doc.text(keyword, chipX + 3, y);
                chipX += chipWidth + chipGap;
            }
            y += chipHeight + 3;
        }
    }

    // Footer on every page
    const totalPages = doc.getNumberOfPages();
    for (let pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) {
        doc.setPage(pageNumber);
        const footerY = pageHeight - 9;
        doc.setDrawColor(...COLORS.border);
        doc.setLineWidth(0.25);
        doc.line(PAGE_MARGIN_X, footerY - 3.5, pageWidth - PAGE_MARGIN_X, footerY - 3.5);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.8);
        doc.setTextColor(...COLORS.muted);
        doc.text("Generated by Rank Pilot - AI SEO Tracker", PAGE_MARGIN_X, footerY);
        doc.text(`Page ${pageNumber} of ${totalPages}`, pageWidth - PAGE_MARGIN_X, footerY, { align: "right" });
    }

    const filename = buildSafeFilename(report.url, report.createdAt);
    doc.save(filename);
    return filename;
}
