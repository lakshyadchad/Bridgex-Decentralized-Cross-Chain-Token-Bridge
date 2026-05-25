import Redis from "ioredis";
import { env } from "../config/env.js";
import { FraudEngine } from "./fraudEngine.js";
import { getTransfer, insertFraudAlert } from "../db/repositories.js";

export class FraudMonitor {
  constructor({
    redis = new Redis(env.REDIS_URL),
    engine = new FraudEngine({
      threshold: env.SIGNATURE_THRESHOLD,
      maxTransfersPerWindow: env.MAX_TRANSFERS_PER_WINDOW
    })
  } = {}) {
    this.redis = redis;
    this.engine = engine;
  }

  async inspectTransfer(transfer) {
    const alerts = [];
    const existing = await getTransfer(transfer.txId);
    const duplicate = this.engine.detectDuplicateTransfer(transfer, existing);
    if (duplicate) {
      alerts.push(duplicate);
    }

    const attempts = await this.incrementWalletAttempts(transfer.sender);
    const excessive = this.engine.detectExcessiveTransferAttempts(transfer.sender, attempts);
    if (excessive) {
      alerts.push(excessive);
    }

    for (const alert of alerts) {
      await insertFraudAlert(alert);
    }

    return alerts;
  }

  async incrementWalletAttempts(wallet) {
    const key = `wallet:${wallet.toLowerCase()}:transfer_attempts`;
    const attempts = await this.redis.incr(key);
    if (attempts === 1) {
      await this.redis.expire(key, env.TRANSFER_WINDOW_SECONDS);
    }
    return attempts;
  }
}
