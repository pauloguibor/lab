export class BinaryDictionary {
    private words: string[] = [];
  
    insert(word: string) {
      this.words.push(word);
    }
  
    finalize() {
      this.words.sort();
    }

    getWords(): string[] {
      return this.words;
    }

    toBinary(): Buffer {
      const headerSize = 4 + 4 + 4 + 4;
      const offsets = new Uint32Array(this.words.length);
      const chunks: Buffer[] = [];
      let byteOffset = 0;

      for (let i = 0; i < this.words.length; i += 1) {
        offsets[i] = byteOffset;
        const encoded = Buffer.from(this.words[i], "utf8");
        chunks.push(encoded, Buffer.from([0]));
        byteOffset += encoded.length + 1;
      }

      const buffer = Buffer.alloc(headerSize + offsets.byteLength + byteOffset);
      let cursor = 0;
      buffer.writeUInt32LE(0x42444943, cursor);
      cursor += 4;
      buffer.writeUInt32LE(1, cursor);
      cursor += 4;
      buffer.writeUInt32LE(this.words.length, cursor);
      cursor += 4;
      buffer.writeUInt32LE(byteOffset, cursor);
      cursor += 4;

      Buffer.from(offsets.buffer).copy(buffer, cursor);
      cursor += offsets.byteLength;

      for (const chunk of chunks) {
        chunk.copy(buffer, cursor);
        cursor += chunk.length;
      }

      return buffer;
    }

    static fromBinary(buffer: Buffer): BinaryDictionary {
      let cursor = 0;
      const magic = buffer.readUInt32LE(cursor);
      cursor += 4;
      if (magic !== 0x42444943) {
        throw new Error("Invalid binary dictionary file");
      }
      const version = buffer.readUInt32LE(cursor);
      cursor += 4;
      if (version !== 1) {
        throw new Error(`Unsupported binary dictionary version: ${version}`);
      }

      const count = buffer.readUInt32LE(cursor);
      cursor += 4;
      const stringBytes = buffer.readUInt32LE(cursor);
      cursor += 4;

      const offsets = new Uint32Array(
        buffer.buffer,
        buffer.byteOffset + cursor,
        count
      );
      cursor += offsets.byteLength;

      const stringsStart = cursor;
      const dict = new BinaryDictionary();
      dict.words = new Array(count);

      for (let i = 0; i < count; i += 1) {
        const start = stringsStart + offsets[i];
        let end = start;
        while (end < stringsStart + stringBytes && buffer[end] !== 0) {
          end += 1;
        }
        dict.words[i] = buffer.subarray(start, end).toString("utf8");
      }

      return dict;
    }

    search(word: string): boolean {
      let left = 0;
      let right = this.words.length - 1;
  
      while (left <= right) {
        const mid = Math.floor((left + right) / 2);
        const value = this.words[mid];
  
        if (value === word) return true;
        if (value < word) left = mid + 1;
        else right = mid - 1;
      }
  
      return false;
    }

    prefixSearch(prefix: string): boolean {
      if (this.words.length === 0) return false;
      const start = this.lowerBound(prefix);
      if (start >= this.words.length) return false;
      return this.words[start].startsWith(prefix);
    }

    private lowerBound(target: string): number {
      let left = 0;
      let right = this.words.length;
      while (left < right) {
        const mid = Math.floor((left + right) / 2);
        if (this.words[mid] < target) left = mid + 1;
        else right = mid;
      }
      return left;
    }
  }
  
