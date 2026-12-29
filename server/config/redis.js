import IORedis from "ioredis";

export function isRedisEnabled() {
    return Boolean(process.env.REDIS_URL && process.env.REDIS_URL.trim());
}

export function createRedisConnection() {
    const redisUrl = process.env.REDIS_URL?.trim();
    if (!redisUrl) {
        throw new Error("REDIS_URL is not configured");
    }

    const connection = new IORedis(redisUrl, {
        maxRetriesPerRequest: null, // Required by BullMQ
        enableReadyCheck: false,
    });

    connection.on("error", (err) => {
        console.error("Redis connection error:", err.message);
    });

    return connection;
}
