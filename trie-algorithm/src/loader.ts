import fs from "fs";
import readline from "readline";

export async function loadDictionary(
  filePath: string,
  onWord: (word: string) => void
) {
  const fileStream = fs.createReadStream(filePath);

  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity,
  });

  for await (const line of rl) {
    const word = normalizeWord(line);
    if (word) onWord(word);
  }
}

function normalizeWord(raw: string): string | null {
  const clean = raw
    .trim()
    .toLowerCase()
    .normalize("NFC")
    .replace(/[^a-zà-ú]/gi, "");

  if (clean.length < 3) return null;
  return clean;
}
