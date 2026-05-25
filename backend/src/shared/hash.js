import { AbiCoder, getBytes, keccak256 } from "ethers";

const coder = AbiCoder.defaultAbiCoder();

export function mintRequestHash(localChainId, managerAddress, request) {
  return keccak256(
    coder.encode(
      [
        "uint256",
        "address",
        "string",
        "bytes32",
        "address",
        "address",
        "uint256",
        "uint256",
        "uint256",
        "address",
        "address",
        "uint256"
      ],
      [
        BigInt(localChainId),
        managerAddress,
        "BRIDGEX_MINT",
        request.sourceTxId,
        request.sender,
        request.recipient,
        BigInt(request.amount),
        BigInt(request.sourceChain),
        BigInt(request.destinationChain),
        request.sourceToken,
        request.destinationToken,
        BigInt(request.sourceTimestamp)
      ]
    )
  );
}

export function unlockRequestHash(localChainId, managerAddress, request) {
  return keccak256(
    coder.encode(
      [
        "uint256",
        "address",
        "string",
        "bytes32",
        "address",
        "address",
        "uint256",
        "uint256",
        "uint256",
        "address",
        "uint256"
      ],
      [
        BigInt(localChainId),
        managerAddress,
        "BRIDGEX_UNLOCK",
        request.burnTxId,
        request.burner,
        request.recipient,
        BigInt(request.amount),
        BigInt(request.sourceChain),
        BigInt(request.destinationChain),
        request.token,
        BigInt(request.burnTimestamp)
      ]
    )
  );
}

export function hashToMessageBytes(hash) {
  return getBytes(hash);
}
