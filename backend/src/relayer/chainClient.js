import { Contract, JsonRpcProvider, Wallet } from "ethers";
import { bridgeEscrowAbi, bridgeManagerAbi } from "../shared/abis.js";

export function createChainClient(chain, privateKey = "") {
  const provider = new JsonRpcProvider(chain.rpcUrl, chain.chainId);
  const signer = privateKey ? new Wallet(privateKey, provider) : null;

  return {
    chain,
    provider,
    signer,
    escrow: new Contract(chain.escrowAddress, bridgeEscrowAbi, signer || provider),
    manager: new Contract(chain.managerAddress, bridgeManagerAbi, signer || provider)
  };
}
