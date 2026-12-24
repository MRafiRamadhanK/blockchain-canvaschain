const { ethers } = require('ethers');
const { existsSync } = require('fs');
const { readFile } = require('fs/promises');
const path = require('path');

// Deploy KanvasChain.sol ke jaringan CointMU.
// Jalankan `cmu compile` lalu `cmu deploy`. cmu mengisi PRIVATE_KEY dan
// CMU_RPC_URL otomatis, lalu mencatat alamat kontrak di deployments/<network>/.
async function main() {
  console.log('Deploying KanvasChain...');

  const artifactPath = path.resolve(__dirname, '../artifacts/KanvasChain.json');
  if (!existsSync(artifactPath)) {
    throw new Error('Artifact not found. Run `cmu compile` first.');
  }

  const artifact = JSON.parse(await readFile(artifactPath, 'utf8'));
  const abi = artifact.abi;
  const bytecode = artifact.evm?.bytecode?.object || artifact.bytecode;

  const privateKey = process.env.PRIVATE_KEY;
  if (!privateKey) throw new Error('PRIVATE_KEY is not set in the environment.');

  const provider = new ethers.JsonRpcProvider(process.env.CMU_RPC_URL || 'http://127.0.0.1:8585');
  const wallet = new ethers.Wallet(privateKey, provider);

  // KanvasChain tidak punya constructor argument.
  const factory = new ethers.ContractFactory(abi, bytecode, wallet);
  const contract = await factory.deploy();
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  const network = await provider.getNetwork();
  console.log(`KanvasChain deployed at ${address} (chainId ${network.chainId})`);
}

main().catch((error) => {
  // Non-zero exit, so `cmu deploy` stops instead of reporting a failed
  // deploy as "All deploy scripts completed."
  console.error(error);
  process.exitCode = 1;
});
