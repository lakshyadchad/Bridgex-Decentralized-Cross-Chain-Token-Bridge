# BridgeX

BridgeX is a free and open-source decentralized cross-chain token bridge scaffold for EVM testnets. It includes Solidity contracts, validator and relayer services, fraud monitoring, a React dashboard, PostgreSQL persistence, Redis caching, Prometheus metrics, and Docker Compose orchestration.

## Supported Networks

- Ethereum Sepolia testnet
- Polygon Amoy testnet
- BNB Smart Chain testnet

All RPC URLs, chain IDs, contract addresses, validator keys, and frontend wallet values are environment-driven.

## Repository Layout

```text
contracts/   Hardhat contracts, deployment script, Solidity tests
backend/     Express API, relayer, validator, fraud detection, metrics
frontend/    React, Vite, TailwindCSS, Wagmi, RainbowKit dashboard
database/    PostgreSQL schema and seed data
docker/      Docker Compose and Prometheus config
tests/       Coverage notes and cross-project test entry points
docs/        Setup guide, architecture, API reference
```

## Quick Start

```powershell
copy .env.example .env
npm.cmd install
npm.cmd run test --workspace contracts
npm.cmd run test --workspace backend
docker compose -f docker/docker-compose.yml up --build
```

Python venv:

```powershell
.venv\Scripts\Activate.ps1
python --version
```

On this Windows machine, use `npm.cmd` if the PowerShell `npm.ps1` shim is blocked by execution policy.

## Docs

- [Setup Guide](docs/setup.md)
- [Architecture](docs/architecture.md)
- [API Documentation](docs/api.md)
