# Architecture

## System Diagram

```mermaid
flowchart TB
  User[Wallet User] --> Frontend[React Dashboard]
  Frontend --> API[Node.js API Gateway]
  Frontend --> EscrowSource[BridgeEscrow on Source Chain]

  EscrowSource --> Event[BridgeTransfer Event]
  Event --> ValidatorA[Validator A]
  Event --> ValidatorB[Validator B]
  Event --> ValidatorC[Validator C]

  ValidatorA --> Signatures[(PostgreSQL Signatures)]
  ValidatorB --> Signatures
  ValidatorC --> Signatures

  Event --> Relayer[Relayer Service]
  Signatures --> Relayer
  Relayer --> ManagerDest[BridgeManager on Destination Chain]
  ManagerDest --> Wrapped[WrappedToken Mint]

  API --> Database[(PostgreSQL)]
  API --> Cache[(Redis)]
  Relayer --> Database
  Relayer --> Cache
  API --> Prometheus[Prometheus Metrics]
  Prometheus --> Grafana[Grafana]

  subgraph Chains
    EscrowSource
    ManagerDest
    Wrapped
  end
```

## Smart Contracts

`BridgeEscrow.sol`

- Custodies original ERC-20 tokens with `SafeERC20`
- Emits `BridgeTransfer`
- Generates unique tx IDs from chain, contract, sender, recipient, amount, destination, and nonce
- Tracks locked and released tx IDs
- Uses `ReentrancyGuard`, `Pausable`, and `AccessControl`

`WrappedToken.sol`

- ERC-20 wrapped asset
- Minting controlled by `MINTER_ROLE`
- Burning supported for redemption

`BridgeManager.sol`

- Verifies 2-of-3 validator signatures
- Mints wrapped tokens on destination chains
- Burns wrapped tokens for redemption
- Unlocks original assets after validator approval
- Blocks replayed mint and unlock requests

## Backend Services

API Gateway:

- `/api/chains`
- `/api/stats`
- `/api/transfers`
- `/api/fraud/alerts`
- `/api/validators/signatures`
- `/metrics`

Relayer:

- Watches escrow events
- Resyncs missed blocks from stored cursors
- Collects validator signatures
- Submits mint transactions
- Marks transfer state as observed, minted, or failed

Validator:

- Watches bridge events
- Verifies source transaction success and confirmations
- Signs canonical request hashes
- Records approval or rejection

Fraud Engine:

- Duplicate transaction detection
- Replay attack detection
- Invalid signature detection
- Excessive transfer attempt detection
- Validator disagreement detection

## Persistence

PostgreSQL stores durable state:

- transfers
- validator signatures
- fraud alerts
- relayer cursors
- chain metadata

Redis stores short-lived counters:

- wallet transfer attempt windows
- retry and rate-limit state

## Reliability Notes

- Relayer cursors support restart recovery.
- Resync depth allows missed block replay after downtime.
- Confirmation checks reduce reorg risk.
- Contract replay maps prevent duplicate mint and unlock execution.
- Fraud alerts are durable and visible in the dashboard.
