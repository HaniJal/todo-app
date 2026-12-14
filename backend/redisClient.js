// Creates the Redis client using the connection details in the .env file.
require("dotenv").config({ quiet: true });
const { createClient } = require("redis");

const redisClient = createClient({
  username: process.env.REDIS_USERNAME || "default",
  password: process.env.REDIS_PASSWORD || undefined,
  socket: {
    host: process.env.REDIS_HOST || "localhost",
    port: Number(process.env.REDIS_PORT) || 6379,
    // Retry a few times, then give up so the server stops with a clear error
    // instead of retrying forever (e.g. wrong password or host).
    reconnectStrategy: (retries) =>
      retries >= 3 ? new Error("Could not connect to Redis. Check your .env file.") : 1000,
  },
});

redisClient.on("error", (err) => console.error("Redis error:", err.message));

module.exports = redisClient;
