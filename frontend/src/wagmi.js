import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { http } from "wagmi";
import { bscTestnet, polygonAmoy, sepolia } from "wagmi/chains";

export const supportedChains = [sepolia, polygonAmoy, bscTestnet];

export const wagmiConfig = getDefaultConfig({
  appName: "BridgeX",
  projectId: import.meta.env.VITE_WALLETCONNECT_PROJECT_ID || "bridgex-local",
  chains: supportedChains,
  transports: {
    [sepolia.id]: http(import.meta.env.VITE_SEPOLIA_RPC_URL),
    [polygonAmoy.id]: http(import.meta.env.VITE_POLYGON_AMOY_RPC_URL),
    [bscTestnet.id]: http(import.meta.env.VITE_BNB_TESTNET_RPC_URL)
  }
});
