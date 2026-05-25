import { Contract, JsonRpcProvider, Wallet } from "ethers";
import { env, activeChains } from "../config/env.js";
import { insertSignature, upsertTransfer } from "../db/repositories.js";
import { FraudEngine } from "../fraud/fraudEngine.js";
import { bridgeEscrowAbi, bridgeManagerAbi } from "../shared/abis.js";
import { hashToMessageBytes, mintRequestHash } from "../shared/hash.js";
import { logger } from "../shared/logger.js";

export class ValidatorService {
  constructor({
    chains = activeChains(),
    privateKey,
    fraudEngine = new FraudEngine({ threshold: env.SIGNATURE_THRESHOLD })
  }) {
    if (!privateKey) {
      throw new Error("Validator private key is required");
    }

    this.wallets = chains.map((chain) => {
      const provider = new JsonRpcProvider(chain.rpcUrl, chain.chainId);
      const wallet = new Wallet(privateKey, provider);
      return {
        chain,
        provider,
        wallet,
        escrow: new Contract(chain.escrowAddress, bridgeEscrowAbi, provider),
        manager: new Contract(chain.managerAddress, bridgeManagerAbi, provider)
      };
    });
    this.fraudEngine = fraudEngine;
  }

  start() {
    for (const client of this.wallets) {
      client.escrow.on("BridgeTransfer", async (_txId, _sender, _amount, _sourceChain, _destinationChain, event) => {
        try {
          await this.signBridgeTransfer(client, event.log || event);
        } catch (error) {
          logger.error({ error, chain: client.chain.key }, "validator failed to sign event");
        }
      });
    }

    logger.info({ address: this.wallets[0]?.wallet.address }, "validator started");
  }

  async signBridgeTransfer(sourceClient, event) {
    const parsed = sourceClient.escrow.interface.parseLog(event);
    const [txId, sender, amount, sourceChain, destinationChain] = parsed.args;
    const receipt = await sourceClient.provider.getTransactionReceipt(event.transactionHash);

    if (!receipt || receipt.status !== 1) {
      await insertSignature({
        txId,
        validator: sourceClient.wallet.address,
        signature: "0x",
        decision: "rejected",
        reason: "source transaction failed"
      });
      return null;
    }

    const confirmations = await receipt.confirmations();
    if (confirmations < env.CONFIRMATIONS_REQUIRED) {
      return null;
    }

    const destination = this.wallets.find((client) => client.chain.chainId === Number(destinationChain));
    if (!destination) {
      await insertSignature({
        txId,
        validator: sourceClient.wallet.address,
        signature: "0x",
        decision: "rejected",
        reason: "unsupported destination chain"
      });
      return null;
    }

    const block = await sourceClient.provider.getBlock(event.blockNumber);
    const request = {
      sourceTxId: txId,
      sender,
      recipient: sender,
      amount: amount.toString(),
      sourceChain: Number(sourceChain),
      destinationChain: Number(destinationChain),
      sourceToken: sourceClient.chain.tokenAddress || sourceClient.chain.escrowAddress,
      destinationToken: destination.chain.wrappedTokenAddress,
      sourceTimestamp: block?.timestamp || Math.floor(Date.now() / 1000)
    };

    await upsertTransfer({
      txId,
      sender,
      recipient: sender,
      amount: amount.toString(),
      sourceChain: Number(sourceChain),
      destinationChain: Number(destinationChain),
      token: sourceClient.chain.tokenAddress || sourceClient.chain.escrowAddress,
      sourceTxHash: event.transactionHash,
      sourceBlock: event.blockNumber,
      eventTimestamp: request.sourceTimestamp,
      status: "observed",
      rawEvent: { validator: sourceClient.wallet.address }
    });

    const digest = mintRequestHash(destination.chain.chainId, destination.chain.managerAddress, request);
    const signature = await sourceClient.wallet.signMessage(hashToMessageBytes(digest));

    return insertSignature({
      txId,
      validator: sourceClient.wallet.address,
      signature,
      decision: "approved"
    });
  }
}
