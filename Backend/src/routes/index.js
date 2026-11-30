import { Router } from "express";
import { getDatabaseStatus } from "../config/db.js";
import v1Router from "./v1/index.js";

const apiRouter = Router();

apiRouter.get("/health", (req, res) => {
  const dbStatus = getDatabaseStatus();
  const statusCode = dbStatus.connected ? 200 : 503;

  res.status(statusCode).json({
    status: dbStatus.connected ? "ok" : "degraded",
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
});

apiRouter.use("/v1", v1Router);

export default apiRouter;
