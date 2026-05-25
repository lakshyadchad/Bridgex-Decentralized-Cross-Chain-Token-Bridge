import { env, validatorPrivateKeys } from "./config/env.js";
import { createApp } from "./app.js";
import { RelayerService } from "./relayer/relayerService.js";
import { ValidatorService } from "./validator/validatorService.js";
import { logger } from "./shared/logger.js";

const app = createApp();
const services = [];

if (env.SERVICE_MODE === "api" || env.SERVICE_MODE === "all") {
  app.listen(env.API_PORT, () => {
    logger.info({ port: env.API_PORT }, "api listening");
  });
}

if ((env.SERVICE_MODE === "relayer" || env.SERVICE_MODE === "all") && env.RELAYER_PRIVATE_KEY) {
  const relayer = new RelayerService();
  services.push(relayer);
  await relayer.start();
}

if (env.SERVICE_MODE === "validator" || env.SERVICE_MODE === "all") {
  for (const privateKey of validatorPrivateKeys()) {
    const validator = new ValidatorService({ privateKey });
    services.push(validator);
    validator.start();
  }
}

process.on("SIGINT", async () => {
  logger.info("shutting down");
  await Promise.all(services.filter((service) => service.stop).map((service) => service.stop()));
  process.exit(0);
});
