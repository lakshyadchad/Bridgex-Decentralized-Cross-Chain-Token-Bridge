import { query } from "./pool.js";

export async function upsertTransfer(transfer) {
  const result = await query(
    `
      insert into transfers (
        tx_id, source_chain, destination_chain, sender, recipient, token,
        amount, status, source_tx_hash, source_block, event_timestamp, raw_event
      )
      values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,to_timestamp($11),$12)
      on conflict (tx_id) do update set
        status = excluded.status,
        recipient = coalesce(excluded.recipient, transfers.recipient),
        source_block = greatest(transfers.source_block, excluded.source_block),
        updated_at = now(),
        raw_event = excluded.raw_event
      returning *
    `,
    [
      transfer.txId,
      transfer.sourceChain,
      transfer.destinationChain,
      transfer.sender,
      transfer.recipient,
      transfer.token,
      transfer.amount.toString(),
      transfer.status || "observed",
      transfer.sourceTxHash,
      transfer.sourceBlock,
      Number(transfer.eventTimestamp || Math.floor(Date.now() / 1000)),
      transfer.rawEvent || {}
    ]
  );
  return result.rows[0];
}

export async function getTransfer(txId) {
  const result = await query("select * from transfers where tx_id = $1", [txId]);
  return result.rows[0] || null;
}

export async function listTransfers({ limit = 50, status } = {}) {
  const result = status
    ? await query(
        "select * from transfers where status = $1 order by created_at desc limit $2",
        [status, limit]
      )
    : await query("select * from transfers order by created_at desc limit $1", [limit]);
  return result.rows;
}

export async function markTransferStatus(txId, status, destinationTxHash = null) {
  const result = await query(
    `
      update transfers
      set status = $2, destination_tx_hash = coalesce($3, destination_tx_hash), updated_at = now()
      where tx_id = $1
      returning *
    `,
    [txId, status, destinationTxHash]
  );
  return result.rows[0] || null;
}

export async function insertSignature(signature) {
  const result = await query(
    `
      insert into validator_signatures (tx_id, validator, signature, decision, reason)
      values ($1,$2,$3,$4,$5)
      on conflict (tx_id, validator) do update set
        signature = excluded.signature,
        decision = excluded.decision,
        reason = excluded.reason,
        created_at = now()
      returning *
    `,
    [
      signature.txId,
      signature.validator,
      signature.signature,
      signature.decision || "approved",
      signature.reason || null
    ]
  );
  return result.rows[0];
}

export async function getSignatures(txId, decision = "approved") {
  const result = await query(
    "select * from validator_signatures where tx_id = $1 and decision = $2 order by created_at asc",
    [txId, decision]
  );
  return result.rows;
}

export async function insertFraudAlert(alert) {
  const result = await query(
    `
      insert into fraud_alerts (type, wallet, tx_id, severity, details)
      values ($1,$2,$3,$4,$5)
      returning *
    `,
    [
      alert.type,
      alert.wallet || null,
      alert.txId || null,
      alert.severity || "medium",
      alert.details || {}
    ]
  );
  return result.rows[0];
}

export async function listFraudAlerts({ limit = 50 } = {}) {
  const result = await query("select * from fraud_alerts order by created_at desc limit $1", [limit]);
  return result.rows;
}

export async function upsertCursor(chainId, contractAddress, blockNumber) {
  await query(
    `
      insert into relayer_cursors (chain_id, contract_address, last_block)
      values ($1,$2,$3)
      on conflict (chain_id, contract_address) do update set
        last_block = greatest(relayer_cursors.last_block, excluded.last_block),
        updated_at = now()
    `,
    [chainId, contractAddress, blockNumber]
  );
}

export async function getCursor(chainId, contractAddress) {
  const result = await query(
    "select last_block from relayer_cursors where chain_id = $1 and contract_address = $2",
    [chainId, contractAddress]
  );
  return result.rows[0]?.last_block || 0;
}

export async function getStats() {
  const result = await query(
    `
      select
        count(*)::int as transfers,
        coalesce(sum(amount::numeric), 0)::text as total_volume,
        count(*) filter (where status = 'minted')::int as minted,
        count(*) filter (where status = 'failed')::int as failed
      from transfers
    `
  );
  return result.rows[0];
}
