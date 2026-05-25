# API Documentation

Base URL:

```text
http://localhost:4000
```

## Health

```http
GET /api/health
```

Response:

```json
{
  "ok": true,
  "service": "bridgex-backend"
}
```

## Chains

```http
GET /api/chains
```

Returns configured Sepolia, Polygon Amoy, and BNB testnet metadata.

## Stats

```http
GET /api/stats
```

Response:

```json
{
  "transfers": 12,
  "total_volume": "25000000",
  "minted": 10,
  "failed": 1
}
```

## Transfers

```http
GET /api/transfers
GET /api/transfers?status=observed
GET /api/transfers/:txId
```

Transfer statuses:

- `observed`
- `minted`
- `failed`

## Fraud Alerts

```http
GET /api/fraud/alerts
```

Example alert:

```json
{
  "type": "replay_attack",
  "wallet": "0x1230000000000000000000000000000000000000",
  "tx_id": "0xabc...",
  "severity": "critical",
  "details": {
    "message": "Transaction id was already finalized or submitted."
  },
  "created_at": "2026-05-24T00:00:00.000Z"
}
```

## Validator Signatures

```http
POST /api/validators/signatures
Content-Type: application/json
```

Request:

```json
{
  "txId": "0xabc...",
  "validator": "0x4560000000000000000000000000000000000000",
  "signature": "0xsig...",
  "decision": "approved"
}
```

Response:

```json
{
  "signature": {
    "tx_id": "0xabc...",
    "validator": "0x4560000000000000000000000000000000000000",
    "decision": "approved"
  }
}
```

## Metrics

```http
GET /metrics
```

Prometheus scrapes this endpoint from the `backend-api` service.
