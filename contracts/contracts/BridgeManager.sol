// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

import "./BridgeEscrow.sol";
import "./WrappedToken.sol";

contract BridgeManager is AccessControl, Pausable, ReentrancyGuard {
    using ECDSA for bytes32;

    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    bytes32 public constant RELAYER_ROLE = keccak256("RELAYER_ROLE");

    string private constant MINT_DOMAIN = "BRIDGEX_MINT";
    string private constant UNLOCK_DOMAIN = "BRIDGEX_UNLOCK";

    uint256 public immutable localChainId;
    uint8 public immutable threshold;
    WrappedToken public immutable wrappedToken;
    BridgeEscrow public immutable escrow;

    mapping(address => bool) public validators;
    mapping(bytes32 => bool) public processedMintTxIds;
    mapping(bytes32 => bool) public processedUnlockTxIds;
    mapping(address => uint256) public redemptionNonces;

    uint256 public validatorCount;

    struct TransferRequest {
        bytes32 sourceTxId;
        address sender;
        address recipient;
        uint256 amount;
        uint256 sourceChain;
        uint256 destinationChain;
        address sourceToken;
        address destinationToken;
        uint256 sourceTimestamp;
    }

    struct UnlockRequest {
        bytes32 burnTxId;
        address burner;
        address recipient;
        uint256 amount;
        uint256 sourceChain;
        uint256 destinationChain;
        address token;
        uint256 burnTimestamp;
    }

    event MintCompleted(
        bytes32 indexed sourceTxId,
        address indexed recipient,
        uint256 amount,
        uint256 sourceChain,
        uint256 destinationChain
    );

    event RedemptionRequested(
        bytes32 indexed burnTxId,
        address indexed burner,
        address indexed recipient,
        uint256 amount,
        uint256 sourceChain,
        uint256 destinationChain,
        uint256 timestamp
    );

    event UnlockCompleted(bytes32 indexed burnTxId, address indexed recipient, uint256 amount);
    event ValidatorUpdated(address indexed validator, bool active);

    constructor(
        uint256 localChainId_,
        WrappedToken wrappedToken_,
        BridgeEscrow escrow_,
        address[] memory initialValidators,
        uint8 threshold_,
        address admin
    ) {
        require(localChainId_ != 0, "chain required");
        require(address(wrappedToken_) != address(0), "wrapped token required");
        require(address(escrow_) != address(0), "escrow required");
        require(admin != address(0), "admin required");
        require(threshold_ > 0, "threshold required");
        require(threshold_ <= initialValidators.length, "threshold too high");

        localChainId = localChainId_;
        wrappedToken = wrappedToken_;
        escrow = escrow_;
        threshold = threshold_;

        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(PAUSER_ROLE, admin);

        for (uint256 i = 0; i < initialValidators.length; i++) {
            _setValidator(initialValidators[i], true);
        }
    }

    function setValidator(address validator, bool active) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _setValidator(validator, active);
    }

    function mintWrapped(
        TransferRequest calldata request,
        bytes[] calldata signatures
    ) external onlyRole(RELAYER_ROLE) nonReentrant whenNotPaused {
        require(request.destinationChain == localChainId, "wrong destination");
        require(request.amount > 0, "amount required");
        require(request.recipient != address(0), "recipient required");
        require(!processedMintTxIds[request.sourceTxId], "already processed");

        bytes32 digest = MessageHashUtils.toEthSignedMessageHash(mintRequestHash(request));
        _verifyThreshold(digest, signatures);

        processedMintTxIds[request.sourceTxId] = true;
        wrappedToken.mint(request.recipient, request.amount);

        emit MintCompleted(
            request.sourceTxId,
            request.recipient,
            request.amount,
            request.sourceChain,
            request.destinationChain
        );
    }

    function burnForRedemption(
        uint256 amount,
        uint256 destinationChain,
        address recipient
    ) external nonReentrant whenNotPaused returns (bytes32 burnTxId) {
        require(amount > 0, "amount required");
        require(destinationChain != localChainId, "same chain");
        require(recipient != address(0), "recipient required");

        uint256 nonce = ++redemptionNonces[msg.sender];
        burnTxId = keccak256(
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

        wrappedToken.burnFrom(msg.sender, amount);

        emit RedemptionRequested(
            burnTxId,
            msg.sender,
            recipient,
            amount,
            localChainId,
            destinationChain,
            block.timestamp
        );
    }

    function unlockOriginal(
        UnlockRequest calldata request,
        bytes[] calldata signatures
    ) external onlyRole(RELAYER_ROLE) nonReentrant whenNotPaused {
        require(request.destinationChain == localChainId, "wrong destination");
        require(request.amount > 0, "amount required");
        require(request.recipient != address(0), "recipient required");
        require(!processedUnlockTxIds[request.burnTxId], "already processed");

        bytes32 digest = MessageHashUtils.toEthSignedMessageHash(unlockRequestHash(request));
        _verifyThreshold(digest, signatures);

        processedUnlockTxIds[request.burnTxId] = true;
        escrow.release(request.recipient, request.amount, request.burnTxId);

        emit UnlockCompleted(request.burnTxId, request.recipient, request.amount);
    }

    function mintRequestHash(TransferRequest calldata request) public view returns (bytes32) {
        return keccak256(
            abi.encode(
                localChainId,
                address(this),
                MINT_DOMAIN,
                request.sourceTxId,
                request.sender,
                request.recipient,
                request.amount,
                request.sourceChain,
                request.destinationChain,
                request.sourceToken,
                request.destinationToken,
                request.sourceTimestamp
            )
        );
    }

    function unlockRequestHash(UnlockRequest calldata request) public view returns (bytes32) {
        return keccak256(
            abi.encode(
                localChainId,
                address(this),
                UNLOCK_DOMAIN,
                request.burnTxId,
                request.burner,
                request.recipient,
                request.amount,
                request.sourceChain,
                request.destinationChain,
                request.token,
                request.burnTimestamp
            )
        );
    }

    function pause() external onlyRole(PAUSER_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(PAUSER_ROLE) {
        _unpause();
    }

    function _setValidator(address validator, bool active) internal {
        require(validator != address(0), "validator required");
        if (validators[validator] == active) {
            return;
        }

        validators[validator] = active;
        validatorCount = active ? validatorCount + 1 : validatorCount - 1;

        emit ValidatorUpdated(validator, active);
    }

    function _verifyThreshold(bytes32 digest, bytes[] calldata signatures) internal view {
        require(signatures.length >= threshold, "not enough signatures");

        address[] memory seen = new address[](signatures.length);
        uint256 approvals = 0;

        for (uint256 i = 0; i < signatures.length; i++) {
            address signer = ECDSA.recover(digest, signatures[i]);
            if (!validators[signer]) {
                continue;
            }

            bool duplicate = false;
            for (uint256 j = 0; j < approvals; j++) {
                if (seen[j] == signer) {
                    duplicate = true;
                    break;
                }
            }

            if (!duplicate) {
                seen[approvals] = signer;
                approvals++;
            }
        }

        require(approvals >= threshold, "threshold not met");
    }
}
