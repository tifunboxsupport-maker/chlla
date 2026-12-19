import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import morgan from "morgan";
import { env } from "./config/env.js";
import apiRouter from "./routes/index.js";
import { notFound } from "./middlewares/notFound.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { ApiError } from "./utils/ApiError.js";
import { getDatabaseStatus } from "./config/db.js";
import { getRobotsTxt, getSitemapXml } from "./modules/cms/cms.controller.js";

const BLOCKED_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function stripUnsafeNoSqlKeys(value) {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      value[i] = stripUnsafeNoSqlKeys(value[i]);
    }
    return value;
  }
  if (value && typeof value === "object" && !(value instanceof Date)) {
    for (const key of Object.keys(value)) {
      if (BLOCKED_KEYS.has(key) || key.startsWith("$") || key.includes(".")) {
        delete value[key];
      } else {
        value[key] = stripUnsafeNoSqlKeys(value[key]);
      }
    }
  }
  return value;
}

const sanitizeNoSqlMiddleware = (req, _res, next) => {
  if (req.body && typeof req.body === "object") stripUnsafeNoSqlKeys(req.body);
  if (req.query && typeof req.query === "object") stripUnsafeNoSqlKeys(req.query);
  if (req.params && typeof req.params === "object") stripUnsafeNoSqlKeys(req.params);
  next();
};

const app = express();

app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

const VERCEL_PROJECT_PREVIEW_ORIGIN_RE = /^https:\/\/chlla(-[a-z0-9-]+)?\.vercel\.app$/i;

app.use(
  cors({
    origin: (origin, callback) => {
      const normalizedOrigin = origin ? origin.replace(/\/+$/, "") : "";
      if (
        !normalizedOrigin ||
        env.CORS_ORIGINS.includes(normalizedOrigin) ||
        VERCEL_PROJECT_PREVIEW_ORIGIN_RE.test(normalizedOrigin)
      ) {
        return callback(null, true);
      }
      return callback(new ApiError(403, "Origin not allowed by CORS"));
    },
    credentials: true,
  })
);

app.use(
  rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.NODE_ENV === "development" ? Math.max(env.RATE_LIMIT_MAX, 2000) : env.RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      statusCode: 429,
      message: "Too many requests, please try again later.",
    },
  })
);

if (env.NODE_ENV !== "test") {
  app.use(morgan(env.NODE_ENV === "production" ? "combined" : "dev"));
}

app.use(
  express.json({
    limit: env.JSON_BODY_LIMIT,
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: env.JSON_BODY_LIMIT }));
app.use(sanitizeNoSqlMiddleware);

app.get("/", (req, res) => {
  res.json({ message: "Challa Brother Tour & Travels API is running" });
});

app.get("/health", (_req, res) => {
  const db = getDatabaseStatus();
  const statusCode = db.connected ? 200 : 503;
  res.status(statusCode).json({
    ok: db.connected,
    db: db.state,
    uptimeSeconds: Math.round(process.uptime()),
  });
});

app.get("/sitemap.xml", getSitemapXml);
app.get("/robots.txt", getRobotsTxt);

app.use("/api", apiRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
