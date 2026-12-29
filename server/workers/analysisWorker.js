import "dotenv/config";
import { Worker } from "bullmq";
import connectDB from "../config/db.js";
import { createRedisConnection, isRedisEnabled } from "../config/redis.js";
import { ANALYSIS_QUEUE_NAME } from "../queues/analysisQueue.js";
import { executeAnalysis } from "../services/analysisService.js";

if (!isRedisEnabled()) {
    console.error("REDIS_URL is required to start the analysis worker.");
    process.exit(1);
}

const concurrency = Math.max(1, parseInt(process.env.WORKER_CONCURRENCY || "5", 10) || 5);

await connectDB();

const connection = createRedisConnection();

const worker = new Worker(
    ANALYSIS_QUEUE_NAME,
    async (job) => {
        const { analysisId } = job.data;
        if (!analysisId) {
            throw new Error("Missing analysisId in job payload");
        }
        return executeAnalysis(analysisId);
    },
    { connection, concurrency }
);

worker.on("ready", () => {
    console.log(`Analysis worker ready (queue=${ANALYSIS_QUEUE_NAME}, concurrency=${concurrency})`);
});

worker.on("completed", (job) => {
    console.log(`Analysis job completed: ${job.id}`);
});

worker.on("failed", (job, err) => {
    console.error(`Analysis job failed: ${job?.id} — ${err.message}`);
});

const shutdown = async (signal) => {
    console.log(`Received ${signal}, shutting down analysis worker...`);
    await worker.close();
    await connection.quit();
    process.exit(0);
};

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
