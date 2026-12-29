import { Queue } from "bullmq";
import { createRedisConnection, isRedisEnabled } from "../config/redis.js";

export const ANALYSIS_QUEUE_NAME = "seo-analysis";

let analysisQueue = null;
let queueConnection = null;

export function getAnalysisQueue() {
    if (!isRedisEnabled()) {
        return null;
    }

    if (!analysisQueue) {
        queueConnection = createRedisConnection();
        analysisQueue = new Queue(ANALYSIS_QUEUE_NAME, {
            connection: queueConnection,
            defaultJobOptions: {
                attempts: 3,
                backoff: {
                    type: "exponential",
                    delay: 3000,
                },
                removeOnComplete: 100,
                removeOnFail: 200,
            },
        });
    }

    return analysisQueue;
}

export async function enqueueAnalysis(analysisId, queueOverride = undefined) {
    const queue = queueOverride !== undefined ? queueOverride : getAnalysisQueue();
    if (!queue) {
        return false;
    }

    const id = String(analysisId);
    await queue.add(
        "run-analysis",
        { analysisId: id },
        { jobId: id }
    );
    return true;
}

export async function closeAnalysisQueue() {
    if (analysisQueue) {
        await analysisQueue.close();
        analysisQueue = null;
    }
    if (queueConnection) {
        await queueConnection.quit();
        queueConnection = null;
    }
}
