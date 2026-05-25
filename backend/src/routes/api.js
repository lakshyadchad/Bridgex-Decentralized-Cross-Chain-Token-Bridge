import { Router } from "express";
import { z } from "zod";
import { chains } from "../config/env.js";
import {
  getStats,
  getTransfer,
  insertSignature,
  listFraudAlerts,
  listTransfers
} from "../db/repositories.js";

const signatureSchema = z.object({
  txId: z.string().min(1),
  validator: z.string().min(1),
  signature: z.string().min(1),
  decision: z.enum(["approved", "rejected"]).default("approved"),
  reason: z.string().optional()
});

export function createApiRouter() {
  const router = Router();

  router.get("/health", (_req, res) => {
    res.json({ ok: true, service: "bridgex-backend" });
  });

  router.get("/chains", (_req, res) => {
    res.json({ chains });
  });

  router.get("/stats", async (_req, res, next) => {
    try {
      res.json(await getStats());
    } catch (error) {
      next(error);
    }
  });

  router.get("/transfers", async (req, res, next) => {
    try {
      const limit = Math.min(Number(req.query.limit || 50), 200);
      res.json({ transfers: await listTransfers({ limit, status: req.query.status }) });
    } catch (error) {
      next(error);
    }
  });

  router.get("/transfers/:txId", async (req, res, next) => {
    try {
      const transfer = await getTransfer(req.params.txId);
      if (!transfer) {
        res.status(404).json({ error: "transfer not found" });
        return;
      }
      res.json({ transfer });
    } catch (error) {
      next(error);
    }
  });

  router.get("/fraud/alerts", async (req, res, next) => {
    try {
      const limit = Math.min(Number(req.query.limit || 50), 200);
      res.json({ alerts: await listFraudAlerts({ limit }) });
    } catch (error) {
      next(error);
    }
  });

  router.post("/validators/signatures", async (req, res, next) => {
    try {
      const input = signatureSchema.parse(req.body);
      res.status(201).json({ signature: await insertSignature(input) });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
