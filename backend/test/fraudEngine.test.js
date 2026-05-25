import { Wallet, id } from "ethers";
import { FraudEngine } from "../src/fraud/fraudEngine.js";

describe("FraudEngine", () => {
  test("detects duplicate transfers", () => {
    const engine = new FraudEngine({ now: () => new Date("2026-01-01T00:00:00Z") });
    const alert = engine.detectDuplicateTransfer(
      { txId: "0xabc", sender: "0x0000000000000000000000000000000000000001" },
      { tx_id: "0xabc" }
    );

    expect(alert).toMatchObject({
      type: "duplicate_transaction",
      txId: "0xabc",
      severity: "high",
      time: "2026-01-01T00:00:00.000Z"
    });
  });

  test("returns null when a transfer is not duplicated", () => {
    const engine = new FraudEngine();
    expect(engine.detectDuplicateTransfer({ txId: "0xabc" }, null)).toBeNull();
  });

  test("detects replay attacks from a processed set", () => {
    const engine = new FraudEngine();
    const alert = engine.detectReplay("0x01", new Set(["0x01"]));

    expect(alert.type).toBe("replay_attack");
    expect(alert.severity).toBe("critical");
  });

  test("handles replay checks from object maps and misses", () => {
    const engine = new FraudEngine();
    expect(engine.detectReplay("0x02", { "0x02": true })).toMatchObject({ type: "replay_attack" });
    expect(engine.detectReplay("0x03", { "0x02": true })).toBeNull();
  });

  test("detects excessive attempts", () => {
    const engine = new FraudEngine({ maxTransfersPerWindow: 2 });
    expect(engine.detectExcessiveTransferAttempts("0xabc", 2)).toBeNull();
    expect(engine.detectExcessiveTransferAttempts("0xabc", 3)).toMatchObject({
      type: "excessive_transfer_attempts"
    });
  });

  test("detects validator disagreement", () => {
    const engine = new FraudEngine({ threshold: 2 });
    const alert = engine.detectValidatorDisagreement({
      txId: "0x123",
      approvals: ["0x1", "0x2"],
      rejections: ["0x3"]
    });

    expect(alert).toMatchObject({
      type: "validator_disagreement",
      severity: "medium"
    });
  });

  test("returns null without validator disagreement and marks weak approvals high severity", () => {
    const engine = new FraudEngine({ threshold: 2 });
    expect(engine.detectValidatorDisagreement({ txId: "0x123", approvals: [], rejections: ["0x3"] })).toBeNull();
    expect(engine.detectValidatorDisagreement({ txId: "0x123", approvals: ["0x1"], rejections: ["0x3"] }))
      .toMatchObject({ severity: "high" });
  });

  test("verifies validator signatures and reports invalid signers", async () => {
    const validatorA = Wallet.createRandom();
    const validatorB = Wallet.createRandom();
    const outsider = Wallet.createRandom();
    const messageHash = id("bridge-request");
    const signatures = [
      await validatorA.signMessage(Buffer.from(messageHash.slice(2), "hex")),
      await outsider.signMessage(Buffer.from(messageHash.slice(2), "hex"))
    ];

    const engine = new FraudEngine({ threshold: 2 });
    const result = engine.detectInvalidSignatures(messageHash, signatures, [
      validatorA.address,
      validatorB.address
    ]);

    expect(result.approvals).toHaveLength(1);
    expect(result.invalid).toHaveLength(1);
    expect(result.alert.type).toBe("invalid_signatures");
  });

  test("accepts enough valid validator signatures", async () => {
    const validatorA = Wallet.createRandom();
    const validatorB = Wallet.createRandom();
    const messageHash = id("valid-request");
    const signatures = [
      await validatorA.signMessage(Buffer.from(messageHash.slice(2), "hex")),
      await validatorB.signMessage(Buffer.from(messageHash.slice(2), "hex")),
      await validatorA.signMessage(Buffer.from(messageHash.slice(2), "hex"))
    ];

    const engine = new FraudEngine({ threshold: 2 });
    const result = engine.detectInvalidSignatures(messageHash, signatures, [
      validatorA.address,
      validatorB.address
    ]);

    expect(result.approvals).toHaveLength(2);
    expect(result.invalid).toHaveLength(0);
    expect(result.alert).toBeNull();
  });

  test("reports malformed signatures", () => {
    const engine = new FraudEngine({ threshold: 1 });
    const result = engine.detectInvalidSignatures(id("bad-request"), ["0x1234"], [
      Wallet.createRandom().address
    ]);

    expect(result.invalid).toHaveLength(1);
    expect(result.alert).toMatchObject({ type: "invalid_signatures" });
  });
});
