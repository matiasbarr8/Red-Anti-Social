const { redisClient } = require("../config/redis");

const CACHE_TTL = 60;
const POSTS_CACHE_KEY = "cache:posts:list";

const cachePosts = async (req, res, next) => {
  // Las consultas filtradas por usuario no utilizan esta caché.
  if (req.query.userId) {
    return next();
  }

  // Si Redis no está disponible, la consulta continúa normalmente a MongoDB.
  if (!redisClient.isReady) {
    return next();
  }

  try {
    const cachedData = await redisClient.get(POSTS_CACHE_KEY);

    if (cachedData) {
      return res.status(200).json(JSON.parse(cachedData));
    }
  } catch (error) {
    console.error("Error al consultar la caché de posts:", error.message);
    return next();
  }

  const originalJson = res.json.bind(res);

  res.json = (data) => {
    if (res.statusCode >= 200 && res.statusCode < 300 && redisClient.isReady) {
      redisClient
        .setEx(POSTS_CACHE_KEY, CACHE_TTL, JSON.stringify(data))
        .catch((error) => {
          console.error("Error al guardar posts en caché:", error.message);
        });
    }

    return originalJson(data);
  };

  return next();
};

module.exports = cachePosts;
