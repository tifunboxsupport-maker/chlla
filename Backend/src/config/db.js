import dns from "node:dns";
import mongoose from "mongoose";
import { env } from "./env.js";

const READY_STATE_MAP = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

let listenersRegistered = false;

const registerConnectionListeners = () => {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on("error", (err) => {
    console.error("MongoDB connection error:", err.message);
  });

  mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected");
  });
};

export const connectDB = async () => {
  mongoose.set("strictQuery", true);

  const currentState = mongoose.connection.readyState;

  if (currentState === 1 || currentState === 2) {
    return mongoose.connection;
  }

  registerConnectionListeners();

  const connectOptions = {
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 20,
    minPoolSize: 2,
    socketTimeoutMS: 45000,
  };

  try {
    await mongoose.connect(env.MONGO_URI, connectOptions);
  } catch (err) {
    if (
      env.MONGO_URI.startsWith("mongodb+srv://") &&
      err?.syscall === "querySrv" &&
      (err?.code === "ECONNREFUSED" || err?.code === "ESERVFAIL" || err?.code === "ETIMEOUT")
    ) {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
      await mongoose.connect(env.MONGO_URI, connectOptions);
    } else {
      throw err;
    }
  }

  console.log("MongoDB connected successfully");
  return mongoose.connection;
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState === 0) {
    return;
  }

  await mongoose.connection.close();
  console.log("MongoDB connection closed gracefully");
};

export const getDatabaseStatus = () => {
  const readyState = mongoose.connection.readyState;
  return {
    connected: readyState === 1,
    state: READY_STATE_MAP[readyState] || "unknown",
  };
};
