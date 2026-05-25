// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract BridgeEscrow is AccessControl, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    bytes32 public constant RELEASE_ROLE = keccak256("RELEASE_ROLE");

    IERC20 public immutable token;
    uint256 public immutable localChainId;

    mapping(address => uint256) public nonces;
    mapping(bytes32 => bool) public lockedTxIds;
    mapping(bytes32 => bool) public releasedTxIds;
    mapping(bytes32 => uint256) public lockedAt;

    event BridgeTransfer(
        bytes32 indexed txId,
        address indexed sender,
        uint256 amount,
        uint256 sourceChain,
        uint256 destinationChain
    );

    event BridgeTransferDetails(
        bytes32 indexed txId,
        address indexed sender,
        address indexed recipient,
        address token,
        uint256 timestamp
    );

    event TokensReleased(bytes32 indexed sourceTxId, address indexed recipient, uint256 amount);

    constructor(IERC20 token_, uint256 localChainId_, address admin) {
        require(address(token_) != address(0), "token required");
        require(admin != address(0), "admin required");

        token = token_;
        localChainId = localChainId_;

        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(PAUSER_ROLE, admin);
    }

    function lock(
        uint256 amount,
        uint256 destinationChain,
        address recipient
    ) external nonReentrant whenNotPaused returns (bytes32 txId) {
        require(amount > 0, "amount required");
        require(destinationChain != localChainId, "same chain");
        require(recipient != address(0), "recipient required");

        uint256 nonce = ++nonces[msg.sender];
        txId = keccak256(
            abi.encode(
                block.chainid,
                address(this),
                msg.sender,
                recipient,
                amount,
                destinationChain,
                nonce
            )
        );

        require(!lockedTxIds[txId], "duplicate tx");
        lockedTxIds[txId] = true;
        lockedAt[txId] = block.timestamp;

        token.safeTransferFrom(msg.sender, address(this), amount);

        emit BridgeTransfer(txId, msg.sender, amount, localChainId, destinationChain);
        emit BridgeTransferDetails(txId, msg.sender, recipient, address(token), block.timestamp);
    }

    function release(
        address recipient,
        uint256 amount,
        bytes32 sourceTxId
    ) external onlyRole(RELEASE_ROLE) nonReentrant whenNotPaused {
        require(recipient != address(0), "recipient required");
        require(amount > 0, "amount required");
        require(!releasedTxIds[sourceTxId], "already released");

        releasedTxIds[sourceTxId] = true;
        token.safeTransfer(recipient, amount);

        emit TokensReleased(sourceTxId, recipient, amount);
    }

    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }
}
