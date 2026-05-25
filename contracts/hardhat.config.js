require("@nomicfoundation/hardhat-toolbox");
require("solidity-coverage");
require("dotenv").config({ path: "../.env" });

const privateKey = process.env.DEPLOYER_PRIVATE_KEY;
const accounts = privateKey ? [privateKey] : [];

module.exports = {
  solidity: {
    version: "0.8.24",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  },
  networks: {
    hardhat: {
      chainId: 31337
    },
    localhost: {
      url: "http://127.0.0.1:8545",
      chainId: 31337
    },
    sepolia: {
      url: process.env.SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com",
      chainId: Number(process.env.SEPOLIA_CHAIN_ID || 11155111),
      accounts
    },
    polygonAmoy: {
      url: process.env.POLYGON_AMOY_RPC_URL || "https://polygon-amoy-bor-rpc.publicnode.com",
      chainId: Number(process.env.POLYGON_AMOY_CHAIN_ID || 80002),
      accounts
    },
    bnbTestnet: {
      url: process.env.BNB_TESTNET_RPC_URL || "https://data-seed-prebsc-1-s1.binance.org:8545",
      chainId: Number(process.env.BNB_TESTNET_CHAIN_ID || 97),
      accounts
    }
  },
  mocha: {
    timeout: 120000
  },
  gasReporter: {
    enabled: process.env.REPORT_GAS === "true"
  }
};
