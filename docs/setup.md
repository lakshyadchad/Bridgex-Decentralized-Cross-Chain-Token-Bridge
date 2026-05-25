# Setup Guide

## Prerequisites

- Node.js 20 or newer
- npm 10 or newer
- Docker Desktop or Docker Engine with Compose
- MetaMask browser extension
- Testnet gas on Sepolia, Polygon Amoy, and BNB Smart Chain testnet

The project uses only free and open-source libraries. Public testnet RPC URLs are configured in `.env.example` and can be replaced with other free public RPC endpoints.

## Python Virtual Environment

A Python virtual environment has been created at the repository root:

```powershell
.venv\Scripts\Activate.ps1
python --version
```

No Python runtime dependency is required for the core bridge. The venv is available for helper scripts, audits, notebooks, or local automation you may add later.

## Install JavaScript Dependencies

```powershell
npm.cmd install
```

If your PowerShell execution policy blocks `npm`, use `npm.cmd` as shown above.

## Configure Environment

```powershell
copy .env.example .env
```

Fill these values:

- `DEPLOYER_PRIVATE_KEY`
- `RELAYER_PRIVATE_KEY`
- `VALIDATOR_A_PRIVATE_KEY`
- `VALIDATOR_B_PRIVATE_KEY`
- `VALIDATOR_C_PRIVATE_KEY`
- `VALIDATOR_ADDRESSES`
- chain-specific contract addresses after deployment
- `VITE_WALLETCONNECT_PROJECT_ID` for WalletConnect support

Keep keys testnet-only and never commit `.env`.

## Compile and Test Contracts

```powershell
npm.cmd run compile --workspace contracts
npm.cmd run test --workspace contracts
npm.cmd run coverage --workspace contracts
```

## Deploy Contracts

Deploy one network at a time after funding the deployer key:

```powershell
npm.cmd run deploy:sepolia --workspace contracts
npm.cmd run deploy:amoy --workspace contracts
npm.cmd run deploy:bnb --workspace contracts
```

The deployment script prints token, escrow, wrapped token, manager, relayer, validator, and threshold values. Copy those addresses into `.env` and the matching `VITE_` frontend variables.

## Run Backend Tests

```powershell
npm.cmd run test --workspace backend
```

Jest enforces 80 percent coverage on the backend fraud detection and request hashing modules.

## Run Locally With Docker Compose

```powershell
docker compose -f docker/docker-compose.yml up --build
```

Local URLs:

- Frontend: `http://localhost:5173`
- API: `http://localhost:4000/api/health`
- Prometheus: `http://localhost:9090`
- Grafana: `http://localhost:3000` with `admin/admin`
- PostgreSQL: `localhost:5432`
- Redis: `localhost:6379`

Compose services:

- `backend-api`: Express API and metrics
- `relayer`: event watcher and mint submitter
- `validator-a`, `validator-b`, `validator-c`: independent validator workers using `VALIDATOR_INDEX`
- `frontend`: Vite dashboard
- `postgres`, `redis`, `prometheus`, `grafana`

## Manual Dev Servers

```powershell
npm.cmd run dev --workspace backend
npm.cmd run dev --workspace frontend
```

## Bridge Flow

1. User connects MetaMask or WalletConnect.
2. User selects source and destination chain.
3. User approves the source ERC-20 token for the escrow contract.
4. User calls `BridgeEscrow.lock`.
5. Validators observe `BridgeTransfer`, verify source transaction finality, and sign the transfer request.
6. Relayer collects 2-of-3 validator signatures.
7. Relayer calls `BridgeManager.mintWrapped` on the destination chain.
8. Wrapped token is minted to the recipient.
9. Reverse redemption burns wrapped tokens and unlocks original tokens through the same validator threshold pattern.

## Free Testnet RPCs

Default `.env.example` RPC values:

- `https://ethereum-sepolia-rpc.publicnode.com`
- `https://polygon-amoy-bor-rpc.publicnode.com`
- `https://data-seed-prebsc-1-s1.binance.org:8545`

These are public endpoints. Replace them if rate limits affect testing.
