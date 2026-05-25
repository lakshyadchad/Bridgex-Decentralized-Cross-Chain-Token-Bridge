insert into chains (chain_id, name, rpc_url)
values
  (11155111, 'Ethereum Sepolia', 'https://ethereum-sepolia-rpc.publicnode.com'),
  (80002, 'Polygon Amoy', 'https://polygon-amoy-bor-rpc.publicnode.com'),
  (97, 'BNB Smart Chain Testnet', 'https://data-seed-prebsc-1-s1.binance.org:8545')
on conflict (chain_id) do update set
  name = excluded.name,
  rpc_url = excluded.rpc_url;
