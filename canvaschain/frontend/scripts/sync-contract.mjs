import { readFile, writeFile } from "node:fs/promises";
import { resolve, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const frontendRoot = resolve(__dirname, "..");
const repoRoot = resolve(frontendRoot, "../..");
const defaultAbiPath = resolve(repoRoot, "canvaschain/artifacts/KanvasChain.json");
const targetPath = resolve(frontendRoot, "src/contracts/KanvasChain.json");

const args = process.argv.slice(2);

function getOption(name, fallback) {
  const index = args.indexOf(`--${name}`);
  return index !== -1 ? args[index + 1] : fallback;
}

const address = getOption("address", args[0]);
const chainId = Number(getOption("chain-id", args[1] ?? 1912));
const abiPath = getOption("abi", defaultAbiPath);
const networkName = getOption(
  "network",
  chainId === 1912
    ? "cointmu"
    : chainId === 31337
      ? "localhost"
      : chainId === 11155111
        ? "sepolia"
        : `chain-${chainId}`
);

function fail(message) {
  console.error(`Error: ${message}`);
  console.error("");
  console.error("Usage: npm run sync:contract -- 0xADDRESS [CHAIN_ID]");
  console.error("   or: npm run sync:contract -- --address 0xADDRESS --chain-id 1912");
  process.exit(1);
}

if (!address || !/^0x[0-9a-fA-F]{40}$/.test(address)) {
  fail("alamat kontrak harus 0x + 40 karakter hex.");
}

if (!Number.isInteger(chainId) || chainId <= 0) {
  fail("chain id harus angka bulat positif (CointMU lokal biasanya 1912).");
}

let artifact;
try {
  artifact = JSON.parse(await readFile(abiPath, "utf8"));
} catch {
  fail(`artifact ABI tidak ditemukan: ${abiPath}. Jalankan "cmu compile" di folder canvaschain dulu.`);
}

if (!Array.isArray(artifact.abi)) fail("artifact tidak memiliki field abi.");

const current = JSON.parse(await readFile(targetPath, "utf8"));
current.contractName = "KanvasChain";
current.abi = artifact.abi;
current.deployments ??= {};
current.deployments[String(chainId)] = {
  address,
  networkName,
  deployedAt: new Date().toISOString(),
};

await writeFile(targetPath, JSON.stringify(current, null, 2) + "\n");

console.log(`Synced KanvasChain ${address} (chain ${chainId}, ${networkName})`);
console.log(`ABI: ${abiPath}`);
console.log(`Output: ${relative(repoRoot, targetPath)}`);