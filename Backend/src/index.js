import { env } from "./config/env.js";
import { connectDB, disconnectDB } from "./config/db.js";
import { seedRbac } from "./config/seedRbac.js";
import { seedVehicleCategories } from "./config/seedVehicleCategories.js";
import { seedTourCategories } from "./config/seedTourCategories.js";
import app from "./app.js";

let server;

const shutdown = async (signal) => {
  console.log(`${signal} received. Shutting down gracefully...`);

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
    }
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error("Error during shutdown:", err.message);
    process.exit(1);
  }
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection:", reason);
  shutdown("unhandledRejection");
});

process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err.message);
  shutdown("uncaughtException");
});

const startServer = async () => {
  try {
    await connectDB();
    await seedRbac();
    await seedVehicleCategories();
    await seedTourCategories();
    server = app.listen(env.PORT, () => {
      console.log(`Server running on http://localhost:${env.PORT}`);
    });
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
};

startServer();
