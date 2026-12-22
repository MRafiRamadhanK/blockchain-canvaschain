const { ethers } = require('ethers');

async function main() {
  console.log('Deploy script executed.');
  // Add your deployment logic here, e.g.
  // const provider = new ethers.JsonRpcProvider(process.env.CMU_RPC_URL);
}

main().catch((error) => {
  // Non-zero exit, so `cmu deploy` stops instead of reporting a failed
  // deploy as "All deploy scripts completed."
  console.error(error);
  process.exitCode = 1;
});
