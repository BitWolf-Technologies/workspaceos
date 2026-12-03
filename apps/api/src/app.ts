import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import pino from "pino";
import { ZodError } from "zod";
import { env } from "./config/env.js";
import { router } from "./routes/index.js";
import { AppError } from "./utils/errors.js";
export const logger = pino({
  level: env.NODE_ENV === "test" ? "silent" : "info",
  redact: ["req.headers.cookie", "password", "passwordHash", "token"],
});
export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY);
  app.use(helmet());
  app.use(cors({ origin: env.WEB_ORIGIN, credentials: true }));
  app.use(express.json({ limit: "3mb" }));
  app.use(cookieParser());
  app.use((req, res, next) => {
    req.requestId = randomUUID();
    res.setHeader("X-Request-Id", req.requestId);
    res.setHeader("Cache-Control", "no-store, private");
    res.on("finish", () =>
      logger.info(
        {
          requestId: req.requestId,
          method: req.method,
          path: req.path,
          status: res.statusCode,
        },
        "request",
      ),
    );
    next();
  });
  app.use(
    "/api",
    rateLimit({
      windowMs: 60000,
      limit: 300,
      standardHeaders: "draft-8",
      legacyHeaders: false,
    }),
  );
  app.use((req, _res, next) => {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
      const origin = req.get("origin");
      if (origin && origin !== env.WEB_ORIGIN)
        return next(new AppError(403, "Origin is not allowed"));
    }
    next();
  });
  app.get("/api/health", (_req, res) => {
    const healthy = mongoose.connection.readyState === 1;
    res.status(healthy ? 200 : 503).json({
      status: healthy ? "healthy" : "degraded",
      database: healthy ? "connected" : "unavailable",
      version: "1.0.0",
    });
  });
  app.use("/api", router);
  app.use((_req, _res, next) => next(new AppError(404, "Endpoint not found")));
  app.use(
    (
      err: any,
      req: express.Request,
      res: express.Response,
      _next: express.NextFunction,
    ) => {
      const status =
        err instanceof AppError
          ? err.status
          : err instanceof ZodError ||
              err.name === "ValidationError" ||
              err.name === "StrictModeError" ||
              err.type === "entity.parse.failed"
            ? 400
            : err.code === 11000
              ? 409
              : err.type === "entity.too.large"
                ? 413
                : 500;
      if (res.headersSent) return;
      if (status === 500) {
        app.locals.errorCount = (app.locals.errorCount || 0) + 1;
        app.locals.lastErrors = [
          { at: new Date(), requestId: req.requestId, path: req.path },
          ...(app.locals.lastErrors || []),
        ].slice(0, 10);
        logger.error(
          { requestId: req.requestId, error: err.message },
          "request failed",
        );
      }
      const message =
        err instanceof ZodError
          ? err.issues
              .map((i: any) => `${i.path.join(".")}: ${i.message}`)
              .join("; ")
          : status === 500
            ? "An unexpected error occurred"
            : err.code === 11000
              ? "A record with these details already exists"
              : err.message;
      res.status(status).json({ error: message, requestId: req.requestId });
    },
  );
  return app;
}
