const redis = require("redis");

const redisClient = redis.createClient({
  url: process.env.REDIS_URL || "redis://localhost:6379",
});

redisClient.on("error", (error) => {
  console.error("Error de conexión con Redis:", error.message);
});

const connectRedis = async () => {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
};

const invalidatePostsCache = async () => {
  if (!redisClient.isReady) return;

  await redisClient.del("cache:posts:list");
};

module.exports = {
  redisClient,
  connectRedis,
  invalidatePostsCache,
};
