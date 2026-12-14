// TODO List backend: Express + Redis
// Runs on http://localhost:3001 and exposes three routes:
//   GET  /load  -> returns the stored TODO list as a JSON array
//   POST /save  -> replaces the stored TODO list with the JSON array in the body
//   GET  /clear -> empties the stored TODO list

const express = require("express");
const cors = require("cors");
// Connection details come from the .env file (see redisClient.js),
// so no password is written in this file.
const redisClient = require("./redisClient");

const PORT = 3001;
const TODO_KEY = "todos"; // the single Redis key that holds the whole list
const EMPTY_LIST = "[]"; // the list is stored as a stringified JSON array

const app = express();

// Allow the Expo web build (served from a different port, e.g. 8081) to call
// this API from the browser. Without this the browser blocks the responses.
app.use(cors());

// Parse JSON request bodies (needed for POST /save). Express's JSON parser
// accepts both objects and arrays, so a body like ["a","b"] is fine.
app.use(express.json());

// GET /load: read the string from Redis, turn it back into an array, send it.
app.get("/load", async (req, res) => {
  try {
    const stored = await redisClient.get(TODO_KEY);
    const todos = stored ? JSON.parse(stored) : [];
    res.json(todos);
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: "load failed" });
  }
});

// POST /save: the body must be a JSON array of strings. It replaces
// whatever list was in Redis before.
app.post("/save", async (req, res) => {
  const todos = req.body;
  if (!Array.isArray(todos) || !todos.every((t) => typeof t === "string")) {
    return res
      .status(400)
      .json({ status: "save failed: body must be a JSON array of strings" });
  }
  try {
    await redisClient.set(TODO_KEY, JSON.stringify(todos));
    res.json({ status: "save successful" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: "save failed" });
  }
});

// GET /clear: overwrite the key with an empty array.
app.get("/clear", async (req, res) => {
  try {
    await redisClient.set(TODO_KEY, EMPTY_LIST);
    res.json({ status: "clear successful" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ status: "clear failed" });
  }
});

async function startServer() {
  try {
    await redisClient.connect();
    const pong = await redisClient.ping();
    console.log(`Connected to Redis successfully (${pong})`);

    // On startup, create an initially empty TODO list in Redis.
    await redisClient.set(TODO_KEY, EMPTY_LIST);
    console.log(`Redis key "${TODO_KEY}" initialised to ${EMPTY_LIST}`);

    app.listen(PORT, () => {
      console.log(`TODO backend listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("Error starting server:", err.message);
    process.exit(1);
  }
}

startServer();
