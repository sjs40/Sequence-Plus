import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { createProxyMiddleware } from "http-proxy-middleware";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());

const FASTAPI_PORT = process.env["FASTAPI_PORT"] || "8001";
const FASTAPI_URL = `http://localhost:${FASTAPI_PORT}`;

// Proxy all /api requests to the FastAPI backend
app.use(
  "/api",
  createProxyMiddleware({
    target: FASTAPI_URL,
    changeOrigin: true,
    on: {
      error: (err, _req, res) => {
        logger.error({ err }, "FastAPI proxy error");
        if (res && "status" in res && typeof (res as any).status === "function") {
          (res as any).status(502).json({ error: "Backend unavailable. Start the FastAPI server." });
        }
      },
    },
  }),
);

export default app;
