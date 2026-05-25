const hre = require("hardhat");
require("dotenv").config({ path: "../.env" });

function parseAddresses(value) {
  return (value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const network = await hre.ethers.provider.getNetwork();
  const localChainId = Number(network.chainId);

  const validatorAddresses = parseAddresses(process.env.VALIDATOR_ADDRESSES);
  if (validatorAddresses.length < 3) {
    throw new Error("VALIDATOR_ADDRESSES must include at least 3 comma-separated validator addresses");
  }

  const threshold = Number(process.env.SIGNATURE_THRESHOLD || 2);
  const relayerAddress = process.env.RELAYER_ADDRESS || deployer.address;

  let tokenAddress = process.env.TOKEN_ADDRESS;
  if (!tokenAddress) {
    const MockERC20 = await hre.ethers.getContractFactory("MockERC20");
    const mock = await MockERC20.deploy("BridgeX Test USDC", "tUSDC");
    await mock.waitForDeployment();
    tokenAddress = await mock.getAddress();
    await mock.mint(deployer.address, hre.ethers.parseUnits("1000000", 6));
  }

  const BridgeEscrow = await hre.ethers.getContractFactory("BridgeEscrow");
  const escrow = await BridgeEscrow.deploy(tokenAddress, localChainId, deployer.address);
  await escrow.waitForDeployment();

  const WrappedToken = await hre.ethers.getContractFactory("WrappedToken");
  const wrapped = await WrappedToken.deploy("Wrapped BridgeX USDC", "wUSDC", deployer.address);
  await wrapped.waitForDeployment();

  const BridgeManager = await hre.ethers.getContractFactory("BridgeManager");
  const manager = await BridgeManager.deploy(
    localChainId,
    await wrapped.getAddress(),
    await escrow.getAddress(),
    validatorAddresses,
    threshold,
    deployer.address
  );
  await manager.waitForDeployment();

  await escrow.grantRole(await escrow.RELEASE_ROLE(), await manager.getAddress());
  await wrapped.grantRole(await wrapped.MINTER_ROLE(), await manager.getAddress());
  await manager.grantRole(await manager.RELAYER_ROLE(), relayerAddress);

  console.log(JSON.stringify({
    network: hre.network.name,
    chainId: localChainId,
    deployer: deployer.address,
    token: tokenAddress,
    escrow: await escrow.getAddress(),
    wrappedToken: await wrapped.getAddress(),
    manager: await manager.getAddress(),
    relayer: relayerAddress,
    validators: validatorAddresses,
    threshold
  }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
