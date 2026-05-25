create extension if not exists "uuid-ossp";

create table if not exists chains (
  chain_id integer primary key,
  name text not null,
  rpc_url text not null,
  escrow_address text,
  manager_address text,
  wrapped_token_address text,
  created_at timestamptz not null default now()
);

create table if not exists transfers (
  tx_id text primary key,
  source_chain integer not null,
  destination_chain integer not null,
  sender text not null,
  recipient text,
  token text not null,
  amount numeric(78, 0) not null,
  status text not null default 'observed',
  source_tx_hash text,
  destination_tx_hash text,
  source_block bigint not null default 0,
  event_timestamp timestamptz not null default now(),
  raw_event jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists validator_signatures (
  id uuid primary key default uuid_generate_v4(),
  tx_id text not null references transfers(tx_id) on delete cascade,
  validator text not null,
  signature text not null,
  decision text not null default 'approved',
  reason text,
  created_at timestamptz not null default now(),
  unique (tx_id, validator)
);

create table if not exists fraud_alerts (
  id uuid primary key default uuid_generate_v4(),
  type text not null,
  wallet text,
  tx_id text,
  severity text not null default 'medium',
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists relayer_cursors (
  chain_id integer not null,
  contract_address text not null,
  last_block bigint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (chain_id, contract_address)
);

create index if not exists idx_transfers_status_created on transfers(status, created_at desc);
create index if not exists idx_transfers_sender on transfers(sender);
create index if not exists idx_transfers_route on transfers(source_chain, destination_chain);
create index if not exists idx_validator_signatures_tx on validator_signatures(tx_id, decision);
create index if not exists idx_fraud_alerts_created on fraud_alerts(created_at desc);
create index if not exists idx_fraud_alerts_type on fraud_alerts(type);
