import fs from "fs";
import path from "path";
import { performance } from "perf_hooks";
import { fileURLToPath } from "url";
import { Trie } from "./trie";
import { BinaryDictionary } from "./binary-dict";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, "..", "data");
const TRIE_PATH = path.join(DATA_DIR, "trie.bin");
const BINARY_PATH = path.join(DATA_DIR, "binary.bin");

function readArgs() {
  const args = process.argv.slice(2);
  const isPrefix = args.includes("--prefix");
  const terms = args.filter((arg) => !arg.startsWith("--"));
  return { isPrefix, terms };
}

function ensureFiles() {
  if (!fs.existsSync(TRIE_PATH)) {
    throw new Error("Trie file not found. Run build first.");
  }
  if (!fs.existsSync(BINARY_PATH)) {
    throw new Error("Binary file not found. Run build first.");
  }
}

function main() {
  const { isPrefix, terms } = readArgs();
  if (terms.length === 0) {
    console.error("Usage: bun run src/search.ts <palavra> [--prefix]");
    process.exit(1);
  }

  ensureFiles();

  const trie = Trie.fromBinary(fs.readFileSync(TRIE_PATH));
  const binary = BinaryDictionary.fromBinary(fs.readFileSync(BINARY_PATH));

  if (isPrefix) {
    const trieStart = performance.now();
    const trieResults = terms.map((term) => trie.startsWith(term));
    const trieEnd = performance.now();

    const binaryStart = performance.now();
    const binaryResults = terms.map((term) => binary.prefixSearch(term));
    const binaryEnd = performance.now();

    for (let i = 0; i < terms.length; i += 1) {
      console.log(`Trie prefix (${terms[i]}):`, trieResults[i]);
    }
    console.log("Trie prefix time (ms):", (trieEnd - trieStart).toFixed(2));

    for (let i = 0; i < terms.length; i += 1) {
      console.log(`Binary prefix (${terms[i]}):`, binaryResults[i]);
    }
    console.log(
      "Binary prefix time (ms):",
      (binaryEnd - binaryStart).toFixed(2)
    );
    return;
  }

  const trieStart = performance.now();
  const trieResults = terms.map((term) => trie.search(term));
  const trieEnd = performance.now();

  const binaryStart = performance.now();
  const binaryResults = terms.map((term) => binary.search(term));
  const binaryEnd = performance.now();

  for (let i = 0; i < terms.length; i += 1) {
    console.log(`Trie search (${terms[i]}):`, trieResults[i]);
  }
  console.log("Trie search time (ms):", (trieEnd - trieStart).toFixed(2));

  for (let i = 0; i < terms.length; i += 1) {
    console.log(`Binary search (${terms[i]}):`, binaryResults[i]);
  }
  console.log("Binary search time (ms):", (binaryEnd - binaryStart).toFixed(2));
}

main();
