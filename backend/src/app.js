import cors from "cors";
import express from "express";
import helmet from "helmet";
import pinoHttp from "pino-http";
import client from "prom-client";
import { createApiRouter } from "./routes/api.js";
import { logger } from "./shared/logger.js";

export function createApp() {
  const app = express();
  const register = new client.Registry();
  client.collectDefaultMetrics({ register });

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));
  app.use(pinoHttp({ logger }));
  app.use("/api", createApiRouter());

  app.get("/metrics", async (_req, res) => {
    res.set("Content-Type", register.contentType);
    res.end(await register.metrics());
  });

  app.use((error, _req, res, _next) => {
    logger.error({ error }, "request failed");
    res.status(error.status || 500).json({
      error: error.message || "internal server error"
    });
  });

  return app;
}
