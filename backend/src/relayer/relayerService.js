import { env, activeChains } from "../config/env.js";
import {
  getCursor,
  getSignatures,
  listTransfers,
  markTransferStatus,
  upsertCursor,
  upsertTransfer
} from "../db/repositories.js";
import { FraudMonitor } from "../fraud/fraudMonitor.js";
import { logger } from "../shared/logger.js";
import { createChainClient } from "./chainClient.js";

export class RelayerService {
  constructor({
    chains = activeChains(),
    privateKey = env.RELAYER_PRIVATE_KEY,
    fraudMonitor = new FraudMonitor(),
    pollIntervalMs = 12000
  } = {}) {
    this.clients = chains.map((chain) => createChainClient(chain, privateKey));
    this.fraudMonitor = fraudMonitor;
    this.pollIntervalMs = pollIntervalMs;
    this.running = false;
  }

  async start() {
    if (this.running) {
      return;
    }

    this.running = true;
    await Promise.all(this.clients.map((client) => this.resyncEscrow(client)));
    this.clients.forEach((client) => this.watchEscrow(client));
    this.pollTimer = setInterval(() => this.submitReadyMints().catch((error) => {
      logger.error({ error }, "mint submission poll failed");
    }), this.pollIntervalMs);

    logger.info({ chains: this.clients.map((client) => client.chain.key) }, "relayer started");
  }

  async stop() {
    this.running = false;
    clearInterval(this.pollTimer);
    await Promise.all(this.clients.map((client) => client.provider.destroy()));
  }

  async resyncEscrow(client) {
    const latest = await client.provider.getBlockNumber();
    const cursor = await getCursor(client.chain.chainId, client.chain.escrowAddress);
    const fromBlock = Math.max(0, Number(cursor) - env.RESYNC_BLOCK_DEPTH);
    const events = await client.escrow.queryFilter(client.escrow.filters.BridgeTransfer(), fromBlock, latest);

    for (const event of events) {
      await this.handleBridgeTransfer(client, event);
    }

    await upsertCursor(client.chain.chainId, client.chain.escrowAddress, latest);
  }

  watchEscrow(client) {
    client.escrow.on("BridgeTransfer", async (_txId, _sender, _amount, _sourceChain, _destinationChain, event) => {
      try {
        await this.handleBridgeTransfer(client, event.log || event);
      } catch (error) {
        logger.error({ error, chain: client.chain.key }, "failed to handle bridge transfer");
      }
    });
  }

  async handleBridgeTransfer(client, event) {
    const parsed = client.escrow.interface.parseLog(event);
    const [txId, sender, amount, sourceChain, destinationChain] = parsed.args;
    const block = await client.provider.getBlock(event.blockNumber);

    const transfer = {
      txId,
      sender,
      recipient: sender,
      amount: amount.toString(),
      sourceChain: Number(sourceChain),
      destinationChain: Number(destinationChain),
      token: client.chain.tokenAddress || client.chain.escrowAddress,
      sourceTxHash: event.transactionHash,
      sourceBlock: event.blockNumber,
      eventTimestamp: block?.timestamp || Math.floor(Date.now() / 1000),
      status: "observed",
      rawEvent: {
        chain: client.chain.key,
        logIndex: event.index
      }
    };

    await this.fraudMonitor.inspectTransfer(transfer);
    await upsertTransfer(transfer);
    await upsertCursor(client.chain.chainId, client.chain.escrowAddress, event.blockNumber);
  }

  async submitReadyMints() {
    const pending = await listTransfers({ status: "observed", limit: 100 });

    for (const transfer of pending) {
      const destination = this.clients.find((client) => client.chain.chainId === Number(transfer.destination_chain));
      if (!destination?.signer) {
        continue;
      }

      const signatures = await getSignatures(transfer.tx_id);
      if (signatures.length < env.SIGNATURE_THRESHOLD) {
        continue;
      }

      const request = {
        sourceTxId: transfer.tx_id,
        sender: transfer.sender,
        recipient: transfer.recipient || transfer.sender,
        amount: transfer.amount,
        sourceChain: transfer.source_chain,
        destinationChain: transfer.destination_chain,
        sourceToken: transfer.token,
        destinationToken: destination.chain.wrappedTokenAddress,
        sourceTimestamp: Math.floor(new Date(transfer.event_timestamp).getTime() / 1000)
      };

      try {
        const tx = await destination.manager.mintWrapped(
          request,
          signatures.map((item) => item.signature)
        );
        const receipt = await tx.wait(env.CONFIRMATIONS_REQUIRED);
        await markTransferStatus(transfer.tx_id, "minted", receipt.hash);
      } catch (error) {
        logger.error({ error, txId: transfer.tx_id }, "mint submission failed");
        await markTransferStatus(transfer.tx_id, "failed");
      }
    }
  }
}
