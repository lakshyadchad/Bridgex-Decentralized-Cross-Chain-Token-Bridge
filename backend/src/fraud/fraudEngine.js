import { getAddress, getBytes, verifyMessage } from "ethers";

export class FraudEngine {
  constructor({
    threshold = 2,
    maxTransfersPerWindow = 10,
    now = () => new Date()
  } = {}) {
    this.threshold = threshold;
    this.maxTransfersPerWindow = maxTransfersPerWindow;
    this.now = now;
  }

  detectDuplicateTransfer(transfer, existingTransfer) {
    if (!existingTransfer) {
      return null;
    }

    return this.createAlert("duplicate_transaction", {
      txId: transfer.txId,
      wallet: transfer.sender,
      severity: "high",
      details: {
        sourceChain: transfer.sourceChain,
        destinationChain: transfer.destinationChain
      }
    });
  }

  detectReplay(txId, processedTxIds) {
    const isReplay = processedTxIds instanceof Set
      ? processedTxIds.has(txId)
      : Boolean(processedTxIds?.[txId]);

    if (!isReplay) {
      return null;
    }

    return this.createAlert("replay_attack", {
      txId,
      severity: "critical",
      details: {
        message: "Transaction id was already finalized or submitted."
      }
    });
  }

  detectExcessiveTransferAttempts(wallet, attemptCount) {
    if (attemptCount <= this.maxTransfersPerWindow) {
      return null;
    }

    return this.createAlert("excessive_transfer_attempts", {
      wallet,
      severity: "medium",
      details: {
        attemptCount,
        threshold: this.maxTransfersPerWindow
      }
    });
  }

  detectValidatorDisagreement({ txId, approvals = [], rejections = [] }) {
    if (approvals.length === 0 || rejections.length === 0) {
      return null;
    }

    return this.createAlert("validator_disagreement", {
      txId,
      severity: approvals.length >= this.threshold ? "medium" : "high",
      details: {
        approvals,
        rejections,
        threshold: this.threshold
      }
    });
  }

  detectInvalidSignatures(messageHash, signatures, validators) {
    const allowedValidators = new Set(validators.map((validator) => this.normalizeAddress(validator)));
    const approvals = [];
    const invalid = [];

    for (const signature of signatures) {
      try {
        const signer = this.normalizeAddress(verifyMessage(getBytes(messageHash), signature));
        if (allowedValidators.has(signer) && !approvals.includes(signer)) {
          approvals.push(signer);
        } else if (!allowedValidators.has(signer)) {
          invalid.push({ signature, signer });
        }
      } catch (error) {
        invalid.push({ signature, error: error.message });
      }
    }

    if (invalid.length > 0 || approvals.length < this.threshold) {
      return {
        approvals,
        invalid,
        alert: this.createAlert("invalid_signatures", {
          severity: approvals.length < this.threshold ? "high" : "medium",
          details: {
            approvals,
            invalidCount: invalid.length,
            threshold: this.threshold
          }
        })
      };
    }

    return { approvals, invalid, alert: null };
  }

  createAlert(type, { wallet = null, txId = null, severity = "medium", details = {} } = {}) {
    return {
      type,
      wallet,
      txId,
      severity,
      details,
      time: this.now().toISOString()
    };
  }

  normalizeAddress(address) {
    return getAddress(address);
  }
}
