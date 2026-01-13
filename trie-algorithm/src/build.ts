import fs from "fs";
import path from "path";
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
  const trie = new Trie();
  const binary = new BinaryDictionary();
  const words: string[] = [];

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

main();
