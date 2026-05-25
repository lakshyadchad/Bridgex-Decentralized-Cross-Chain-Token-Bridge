import { bscTestnet, polygonAmoy, sepolia } from "wagmi/chains";

export const bridgeEscrowAbi = [
  {
    type: "function",
    name: "lock",
    stateMutability: "nonpayable",
    inputs: [
      { name: "amount", type: "uint256" },
      { name: "destinationChain", type: "uint256" },
      { name: "recipient", type: "address" }
    ],
    outputs: [{ name: "txId", type: "bytes32" }]
  }
];

export const erc20Abi = [
  {
    type: "function",
    name: "approve",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" }
    ],
    outputs: [{ name: "ok", type: "bool" }]
  },
  {
    type: "function",
    name: "allowance",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" }
    ],
    outputs: [{ name: "amount", type: "uint256" }]
  }
];

export const escrowAddresses = {
  [sepolia.id]: import.meta.env.VITE_SEPOLIA_ESCROW_ADDRESS,
  [polygonAmoy.id]: import.meta.env.VITE_POLYGON_AMOY_ESCROW_ADDRESS,
  [bscTestnet.id]: import.meta.env.VITE_BNB_TESTNET_ESCROW_ADDRESS
};

export const tokenAddresses = {
  [sepolia.id]: import.meta.env.VITE_SEPOLIA_TOKEN_ADDRESS,
  [polygonAmoy.id]: import.meta.env.VITE_POLYGON_AMOY_TOKEN_ADDRESS,
  [bscTestnet.id]: import.meta.env.VITE_BNB_TESTNET_TOKEN_ADDRESS
};

export const chainOptions = [
  { id: sepolia.id, name: "Ethereum Sepolia", symbol: "ETH" },
  { id: polygonAmoy.id, name: "Polygon Amoy", symbol: "MATIC" },
  { id: bscTestnet.id, name: "BNB Testnet", symbol: "tBNB" }
];
