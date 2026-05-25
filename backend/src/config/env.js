import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.string().default("development"),
  LOG_LEVEL: z.string().default("info"),
  API_PORT: z.coerce.number().default(4000),
  SERVICE_MODE: z.enum(["api", "relayer", "validator", "all"]).default("all"),
  DATABASE_URL: z.string().default("postgres://bridgex:bridgex@localhost:5432/bridgex"),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  SEPOLIA_RPC_URL: z.string().url().default("https://ethereum-sepolia-rpc.publicnode.com"),
  POLYGON_AMOY_RPC_URL: z.string().url().default("https://polygon-amoy-bor-rpc.publicnode.com"),
  BNB_TESTNET_RPC_URL: z.string().url().default("https://data-seed-prebsc-1-s1.binance.org:8545"),
  SEPOLIA_CHAIN_ID: z.coerce.number().default(11155111),
  POLYGON_AMOY_CHAIN_ID: z.coerce.number().default(80002),
  BNB_TESTNET_CHAIN_ID: z.coerce.number().default(97),
  SEPOLIA_ESCROW_ADDRESS: z.string().optional().default(""),
  SEPOLIA_MANAGER_ADDRESS: z.string().optional().default(""),
  SEPOLIA_WRAPPED_TOKEN_ADDRESS: z.string().optional().default(""),
  SEPOLIA_TOKEN_ADDRESS: z.string().optional().default(""),
  POLYGON_AMOY_ESCROW_ADDRESS: z.string().optional().default(""),
  POLYGON_AMOY_MANAGER_ADDRESS: z.string().optional().default(""),
  POLYGON_AMOY_WRAPPED_TOKEN_ADDRESS: z.string().optional().default(""),
  POLYGON_AMOY_TOKEN_ADDRESS: z.string().optional().default(""),
  BNB_TESTNET_ESCROW_ADDRESS: z.string().optional().default(""),
  BNB_TESTNET_MANAGER_ADDRESS: z.string().optional().default(""),
  BNB_TESTNET_WRAPPED_TOKEN_ADDRESS: z.string().optional().default(""),
  BNB_TESTNET_TOKEN_ADDRESS: z.string().optional().default(""),
  RELAYER_PRIVATE_KEY: z.string().optional().default(""),
  VALIDATOR_PRIVATE_KEY: z.string().optional().default(""),
  VALIDATOR_INDEX: z.string().optional().default(""),
  VALIDATOR_A_PRIVATE_KEY: z.string().optional().default(""),
  VALIDATOR_B_PRIVATE_KEY: z.string().optional().default(""),
  VALIDATOR_C_PRIVATE_KEY: z.string().optional().default(""),
  VALIDATOR_ADDRESSES: z.string().optional().default(""),
  SIGNATURE_THRESHOLD: z.coerce.number().min(1).default(2),
  MAX_TRANSFERS_PER_WINDOW: z.coerce.number().min(1).default(10),
  TRANSFER_WINDOW_SECONDS: z.coerce.number().min(1).default(300),
  CONFIRMATIONS_REQUIRED: z.coerce.number().min(0).default(3),
  RESYNC_BLOCK_DEPTH: z.coerce.number().min(0).default(64)
});

export const env = schema.parse(process.env);

export const chains = [
  {
    key: "sepolia",
    name: "Ethereum Sepolia",
    chainId: env.SEPOLIA_CHAIN_ID,
    rpcUrl: env.SEPOLIA_RPC_URL,
    escrowAddress: env.SEPOLIA_ESCROW_ADDRESS,
    managerAddress: env.SEPOLIA_MANAGER_ADDRESS,
    wrappedTokenAddress: env.SEPOLIA_WRAPPED_TOKEN_ADDRESS,
    tokenAddress: env.SEPOLIA_TOKEN_ADDRESS
  },
  {
    key: "polygonAmoy",
    name: "Polygon Amoy",
    chainId: env.POLYGON_AMOY_CHAIN_ID,
    rpcUrl: env.POLYGON_AMOY_RPC_URL,
    escrowAddress: env.POLYGON_AMOY_ESCROW_ADDRESS,
    managerAddress: env.POLYGON_AMOY_MANAGER_ADDRESS,
    wrappedTokenAddress: env.POLYGON_AMOY_WRAPPED_TOKEN_ADDRESS,
    tokenAddress: env.POLYGON_AMOY_TOKEN_ADDRESS
  },
  {
    key: "bnbTestnet",
    name: "BNB Smart Chain Testnet",
    chainId: env.BNB_TESTNET_CHAIN_ID,
    rpcUrl: env.BNB_TESTNET_RPC_URL,
    escrowAddress: env.BNB_TESTNET_ESCROW_ADDRESS,
    managerAddress: env.BNB_TESTNET_MANAGER_ADDRESS,
    wrappedTokenAddress: env.BNB_TESTNET_WRAPPED_TOKEN_ADDRESS,
    tokenAddress: env.BNB_TESTNET_TOKEN_ADDRESS
  }
];

export function activeChains() {
  return chains.filter((chain) => chain.escrowAddress && chain.managerAddress);
}

export function validatorPrivateKeys() {
  if (env.VALIDATOR_PRIVATE_KEY) {
    return [env.VALIDATOR_PRIVATE_KEY];
  }

  const keys = [
    env.VALIDATOR_A_PRIVATE_KEY,
    env.VALIDATOR_B_PRIVATE_KEY,
    env.VALIDATOR_C_PRIVATE_KEY
  ].filter(Boolean);

  if (env.VALIDATOR_INDEX !== "") {
    const key = keys[Number(env.VALIDATOR_INDEX)];
    return key ? [key] : [];
  }

  return keys;
}

export function validatorAddresses() {
  return env.VALIDATOR_ADDRESSES
    .split(",")
    .map((address) => address.trim())
    .filter(Boolean);
}
