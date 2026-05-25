const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("BridgeX contracts", function () {
  async function deployFixture() {
    const [owner, user, relayer, validatorA, validatorB, validatorC, stranger] = await ethers.getSigners();
    const localChainId = 31337n;
    const remoteChainId = 80002n;

    const MockERC20 = await ethers.getContractFactory("MockERC20");
    const token = await MockERC20.deploy("USD Coin", "USDC");

    const BridgeEscrow = await ethers.getContractFactory("BridgeEscrow");
    const escrow = await BridgeEscrow.deploy(token.target, localChainId, owner.address);

    const WrappedToken = await ethers.getContractFactory("WrappedToken");
    const wrapped = await WrappedToken.deploy("Wrapped USDC", "wUSDC", owner.address);

    const BridgeManager = await ethers.getContractFactory("BridgeManager");
    const manager = await BridgeManager.deploy(
      localChainId,
      wrapped.target,
      escrow.target,
      [validatorA.address, validatorB.address, validatorC.address],
      2,
      owner.address
    );

    await escrow.grantRole(await escrow.RELEASE_ROLE(), manager.target);
    await wrapped.grantRole(await wrapped.MINTER_ROLE(), manager.target);
    await manager.grantRole(await manager.RELAYER_ROLE(), relayer.address);

    await token.mint(user.address, ethers.parseUnits("1000", 6));
    await token.mint(escrow.target, ethers.parseUnits("500", 6));

    return {
      owner,
      user,
      relayer,
      validatorA,
      validatorB,
      validatorC,
      stranger,
      token,
      escrow,
      wrapped,
      manager,
      localChainId,
      remoteChainId
    };
  }

  async function signMint(manager, request, signers) {
    const hash = await manager.mintRequestHash(request);
    return Promise.all(signers.map((signer) => signer.signMessage(ethers.getBytes(hash))));
  }

  async function signUnlock(manager, request, signers) {
    const hash = await manager.unlockRequestHash(request);
    return Promise.all(signers.map((signer) => signer.signMessage(ethers.getBytes(hash))));
  }

  it("locks tokens and emits a verifiable transfer event", async function () {
    const { user, token, escrow, remoteChainId } = await deployFixture();
    const amount = ethers.parseUnits("25", 6);

    await token.connect(user).approve(escrow.target, amount);

    await expect(escrow.connect(user).lock(amount, remoteChainId, user.address))
      .to.emit(escrow, "BridgeTransfer")
      .withArgs(
        anyValue,
        user.address,
        amount,
        31337n,
        remoteChainId
      );

    expect(await token.balanceOf(escrow.target)).to.equal(ethers.parseUnits("525", 6));
  });

  it("mints wrapped tokens with two-of-three validator consensus", async function () {
    const { user, relayer, validatorA, validatorB, token, wrapped, manager, localChainId, remoteChainId } =
      await deployFixture();

    const amount = ethers.parseUnits("10", 6);
    const request = {
      sourceTxId: ethers.id("source-lock-1"),
      sender: user.address,
      recipient: user.address,
      amount,
      sourceChain: remoteChainId,
      destinationChain: localChainId,
      sourceToken: token.target,
      destinationToken: wrapped.target,
      sourceTimestamp: BigInt(await time.latest())
    };

    const signatures = await signMint(manager, request, [validatorA, validatorB]);

    await expect(manager.connect(relayer).mintWrapped(request, signatures))
      .to.emit(manager, "MintCompleted")
      .withArgs(request.sourceTxId, user.address, amount, remoteChainId, localChainId);

    expect(await wrapped.balanceOf(user.address)).to.equal(amount);
  });

  it("rejects replayed mint requests", async function () {
    const { user, relayer, validatorA, validatorB, token, wrapped, manager, localChainId, remoteChainId } =
      await deployFixture();

    const request = {
      sourceTxId: ethers.id("source-lock-2"),
      sender: user.address,
      recipient: user.address,
      amount: ethers.parseUnits("5", 6),
      sourceChain: remoteChainId,
      destinationChain: localChainId,
      sourceToken: token.target,
      destinationToken: wrapped.target,
      sourceTimestamp: BigInt(await time.latest())
    };

    const signatures = await signMint(manager, request, [validatorA, validatorB]);
    await manager.connect(relayer).mintWrapped(request, signatures);

    await expect(manager.connect(relayer).mintWrapped(request, signatures)).to.be.revertedWith("already processed");
  });

  it("rejects invalid or insufficient validator signatures", async function () {
    const { user, relayer, validatorA, stranger, token, wrapped, manager, localChainId, remoteChainId } =
      await deployFixture();

    const request = {
      sourceTxId: ethers.id("source-lock-3"),
      sender: user.address,
      recipient: user.address,
      amount: ethers.parseUnits("5", 6),
      sourceChain: remoteChainId,
      destinationChain: localChainId,
      sourceToken: token.target,
      destinationToken: wrapped.target,
      sourceTimestamp: BigInt(await time.latest())
    };

    const signatures = await signMint(manager, request, [validatorA, stranger]);

    await expect(manager.connect(relayer).mintWrapped(request, signatures)).to.be.revertedWith("threshold not met");
  });

  it("burns wrapped tokens and unlocks original tokens after validator approval", async function () {
    const { user, relayer, validatorA, validatorB, token, wrapped, manager, localChainId, remoteChainId } =
      await deployFixture();

    const amount = ethers.parseUnits("7", 6);
    const mintRequest = {
      sourceTxId: ethers.id("source-lock-4"),
      sender: user.address,
      recipient: user.address,
      amount,
      sourceChain: remoteChainId,
      destinationChain: localChainId,
      sourceToken: token.target,
      destinationToken: wrapped.target,
      sourceTimestamp: BigInt(await time.latest())
    };

    const mintSignatures = await signMint(manager, mintRequest, [validatorA, validatorB]);
    await manager.connect(relayer).mintWrapped(mintRequest, mintSignatures);

    await wrapped.connect(user).approve(manager.target, amount);
    const burnReceipt = await (await manager.connect(user).burnForRedemption(amount, remoteChainId, user.address)).wait();
    const event = burnReceipt.logs
      .map((log) => {
        try {
          return manager.interface.parseLog(log);
        } catch (_) {
          return null;
        }
      })
      .find((parsed) => parsed && parsed.name === "RedemptionRequested");

    const unlockRequest = {
      burnTxId: event.args.burnTxId,
      burner: user.address,
      recipient: user.address,
      amount,
      sourceChain: localChainId,
      destinationChain: localChainId,
      token: token.target,
      burnTimestamp: BigInt(await time.latest())
    };

    const unlockSignatures = await signUnlock(manager, unlockRequest, [validatorA, validatorB]);
    await expect(manager.connect(relayer).unlockOriginal(unlockRequest, unlockSignatures))
      .to.emit(manager, "UnlockCompleted")
      .withArgs(unlockRequest.burnTxId, user.address, amount);
  });
});

const anyValue = require("@nomicfoundation/hardhat-chai-matchers/withArgs").anyValue;
