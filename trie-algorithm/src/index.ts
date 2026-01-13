import fs from "fs";
import path from "path";
import { performance } from "perf_hooks";
import { fileURLToPath } from "url";
import { Trie } from "./trie";
import { BinaryDictionary } from "./binary-dict";
import { loadDictionary } from "./loader";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, "..", "data");
const FILE_PATH = path.join(DATA_DIR, "br-utf8.txt");
const TRIE_PATH = path.join(DATA_DIR, "trie.bin");
const BINARY_PATH = path.join(DATA_DIR, "binary.bin");

async function main() {
  const rebuild = process.argv.includes("--rebuild");
  const hasPersisted =
    fs.existsSync(TRIE_PATH) && fs.existsSync(BINARY_PATH) && !rebuild;

  let trie: Trie;
  let binary: BinaryDictionary;
  let words: string[] = [];

  if (hasPersisted) {
    console.time("load-trie");
    const trieBuffer = fs.readFileSync(TRIE_PATH);
    trie = Trie.fromBinary(trieBuffer);
    console.timeEnd("load-trie");

    console.time("load-binary");
    const binaryBuffer = fs.readFileSync(BINARY_PATH);
    binary = BinaryDictionary.fromBinary(binaryBuffer);
    console.timeEnd("load-binary");

    words = binary.getWords();
  } else {
    trie = new Trie();
    binary = new BinaryDictionary();

    console.time("load-dictionary");
    await loadDictionary(FILE_PATH, (word) => {
      words.push(word);
    });
    console.timeEnd("load-dictionary");

    console.time("build-trie");
    for (const word of words) {
      trie.insert(word);
    }
    console.timeEnd("build-trie");

    console.time("build-binary");
    for (const word of words) {
      binary.insert(word);
    }
    binary.finalize();
    console.timeEnd("build-binary");

    console.time("save-trie");
    fs.writeFileSync(TRIE_PATH, trie.toBinary());
    console.timeEnd("save-trie");

    console.time("save-binary");
    fs.writeFileSync(BINARY_PATH, binary.toBinary());
    console.timeEnd("save-binary");
  }

  const sampleSize = Math.min(10000, words.length);
  const sampleWords = words.slice(0, sampleSize);
  const missingWords = sampleWords.map((word) => `${word}z`);
  const samplePrefixes = sampleWords.map((word) =>
    word.length >= 3 ? word.slice(0, 3) : word
  );

  const trieSearchStart = performance.now();
  let trieHits = 0;
  for (const word of sampleWords) {
    if (trie.search(word)) trieHits += 1;
  }
  for (const word of missingWords) {
    if (trie.search(word)) trieHits += 1;
  }
  const trieSearchEnd = performance.now();

  const triePrefixStart = performance.now();
  let triePrefixHits = 0;
  for (const prefix of samplePrefixes) {
    if (trie.startsWith(prefix)) triePrefixHits += 1;
  }
  const triePrefixEnd = performance.now();

  const binarySearchStart = performance.now();
  let binaryHits = 0;
  for (const word of sampleWords) {
    if (binary.search(word)) binaryHits += 1;
  }
  for (const word of missingWords) {
    if (binary.search(word)) binaryHits += 1;
  }
  const binarySearchEnd = performance.now();

  console.log("Trie hits:", trieHits);
  console.log(
    "Trie search time (ms):",
    (trieSearchEnd - trieSearchStart).toFixed(2)
  );
  console.log("Trie prefix hits:", triePrefixHits);
  console.log(
    "Trie prefix time (ms):",
    (triePrefixEnd - triePrefixStart).toFixed(2)
  );
  console.log("Binary hits:", binaryHits);
  console.log(
    "Binary search time (ms):",
    (binarySearchEnd - binarySearchStart).toFixed(2)
  );
}

main();
