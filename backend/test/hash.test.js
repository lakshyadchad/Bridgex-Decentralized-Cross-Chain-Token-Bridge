import { getAddress } from "ethers";
import { hashToMessageBytes, mintRequestHash, unlockRequestHash } from "../src/shared/hash.js";

const manager = "0x1000000000000000000000000000000000000000";
const sender = "0x2000000000000000000000000000000000000000";
const recipient = "0x3000000000000000000000000000000000000000";
const token = "0x4000000000000000000000000000000000000000";
const wrapped = "0x5000000000000000000000000000000000000000";

describe("request hashing", () => {
  test("builds stable mint request hashes", () => {
    const request = {
      sourceTxId: "0x" + "11".repeat(32),
      sender,
      recipient,
      amount: "100",
      sourceChain: 11155111,
      destinationChain: 80002,
      sourceToken: token,
      destinationToken: wrapped,
      sourceTimestamp: 123
    };

    const hash = mintRequestHash(80002, manager, request);
    expect(hash).toMatch(/^0x[0-9a-f]{64}$/);
    expect(hash).toBe(mintRequestHash(80002, getAddress(manager), request));
    expect(hashToMessageBytes(hash)).toHaveLength(32);
  });

  test("builds stable unlock request hashes", () => {
    const request = {
      burnTxId: "0x" + "22".repeat(32),
      burner: sender,
      recipient,
      amount: "100",
      sourceChain: 80002,
      destinationChain: 11155111,
      token,
      burnTimestamp: 456
    };

    const hash = unlockRequestHash(11155111, manager, request);
    expect(hash).toMatch(/^0x[0-9a-f]{64}$/);
  });
});
