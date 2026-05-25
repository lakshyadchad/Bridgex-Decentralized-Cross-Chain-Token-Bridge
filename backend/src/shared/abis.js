export const bridgeEscrowAbi = [
  "event BridgeTransfer(bytes32 indexed txId,address indexed sender,uint256 amount,uint256 sourceChain,uint256 destinationChain)",
  "event BridgeTransferDetails(bytes32 indexed txId,address indexed sender,address indexed recipient,address token,uint256 timestamp)",
  "function lock(uint256 amount,uint256 destinationChain,address recipient) returns (bytes32)",
  "function releasedTxIds(bytes32 sourceTxId) view returns (bool)"
];

export const bridgeManagerAbi = [
  "event MintCompleted(bytes32 indexed sourceTxId,address indexed recipient,uint256 amount,uint256 sourceChain,uint256 destinationChain)",
  "event RedemptionRequested(bytes32 indexed burnTxId,address indexed burner,address indexed recipient,uint256 amount,uint256 sourceChain,uint256 destinationChain,uint256 timestamp)",
  "event UnlockCompleted(bytes32 indexed burnTxId,address indexed recipient,uint256 amount)",
  "function mintWrapped((bytes32 sourceTxId,address sender,address recipient,uint256 amount,uint256 sourceChain,uint256 destinationChain,address sourceToken,address destinationToken,uint256 sourceTimestamp) request,bytes[] signatures)",
  "function unlockOriginal((bytes32 burnTxId,address burner,address recipient,uint256 amount,uint256 sourceChain,uint256 destinationChain,address token,uint256 burnTimestamp) request,bytes[] signatures)",
  "function mintRequestHash((bytes32 sourceTxId,address sender,address recipient,uint256 amount,uint256 sourceChain,uint256 destinationChain,address sourceToken,address destinationToken,uint256 sourceTimestamp) request) view returns (bytes32)",
  "function unlockRequestHash((bytes32 burnTxId,address burner,address recipient,uint256 amount,uint256 sourceChain,uint256 destinationChain,address token,uint256 burnTimestamp) request) view returns (bytes32)",
  "function processedMintTxIds(bytes32 sourceTxId) view returns (bool)",
  "function processedUnlockTxIds(bytes32 burnTxId) view returns (bool)"
];
