export class TrieNode {
    children: Map<string, TrieNode>;
    isEndOfWord: boolean;
  
    constructor() {
      this.children = new Map();
      this.isEndOfWord = false;
    }
  }
  
export class Trie {
    private root: TrieNode;
  
    constructor(root?: TrieNode) {
      this.root = root ?? new TrieNode();
    }
  
    insert(word: string): void {
      let current = this.root;
      for (const char of word) {
        if (!current.children.has(char)) {
          current.children.set(char, new TrieNode());
        }
        current = current.children.get(char)!;
      }
      current.isEndOfWord = true;
    }
  
    search(word: string): boolean {
      const node = this.searchNode(word);
      return node !== null && node.isEndOfWord;
    }
  
    startsWith(prefix: string): boolean {
      return this.searchNode(prefix) !== null;
    }
  
    private searchNode(str: string): TrieNode | null {
      let current = this.root;
      for (const char of str) {
        if (!current.children.has(char)) return null;
        current = current.children.get(char)!;
      }
      return current;
    }

    toBinary(): Buffer {
      const nodeList: TrieNode[] = [];
      const nodeIndex = new Map<TrieNode, number>();

      const getIndex = (node: TrieNode) => {
        const existing = nodeIndex.get(node);
        if (existing !== undefined) return existing;
        const idx = nodeList.length;
        nodeList.push(node);
        nodeIndex.set(node, idx);
        return idx;
      };

      getIndex(this.root);

      const edges: {
        labelOffset: number;
        labelLength: number;
        childIndex: number;
      }[] = [];
      const labelChunks: Buffer[] = [];
      let labelBytes = 0;

      for (let i = 0; i < nodeList.length; i += 1) {
        const node = nodeList[i];
        const entries = Array.from(node.children.entries()).sort((a, b) =>
          a[0].localeCompare(b[0])
        );

        for (const [label, child] of entries) {
          const childIndex = getIndex(child);
          const encoded = Buffer.from(label, "utf8");
          const labelOffset = labelBytes;
          const labelLength = encoded.length;
          labelChunks.push(encoded);
          labelBytes += labelLength;
          edges.push({ labelOffset, labelLength, childIndex });
        }
      }

      const headerSize = 4 + 4 + 4 + 4 + 4;
      const nodeEntrySize = 12;
      const edgeEntrySize = 12;
      const totalSize =
        headerSize +
        nodeList.length * nodeEntrySize +
        edges.length * edgeEntrySize +
        labelBytes;

      const buffer = Buffer.alloc(totalSize);
      let cursor = 0;
      buffer.writeUInt32LE(0x54524945, cursor);
      cursor += 4;
      buffer.writeUInt32LE(1, cursor);
      cursor += 4;
      buffer.writeUInt32LE(nodeList.length, cursor);
      cursor += 4;
      buffer.writeUInt32LE(edges.length, cursor);
      cursor += 4;
      buffer.writeUInt32LE(labelBytes, cursor);
      cursor += 4;

      let edgeCursor = 0;
      for (let i = 0; i < nodeList.length; i += 1) {
        const node = nodeList[i];
        const entries = Array.from(node.children.entries()).sort((a, b) =>
          a[0].localeCompare(b[0])
        );
        const firstEdge = edgeCursor;
        const edgeCount = entries.length;

        buffer.writeUInt32LE(firstEdge, cursor);
        cursor += 4;
        buffer.writeUInt32LE(edgeCount, cursor);
        cursor += 4;
        buffer.writeUInt32LE(node.isEndOfWord ? 1 : 0, cursor);
        cursor += 4;

        edgeCursor += edgeCount;
      }

      for (const edge of edges) {
        buffer.writeUInt32LE(edge.labelOffset, cursor);
        cursor += 4;
        buffer.writeUInt32LE(edge.labelLength, cursor);
        cursor += 4;
        buffer.writeUInt32LE(edge.childIndex, cursor);
        cursor += 4;
      }

      for (const chunk of labelChunks) {
        chunk.copy(buffer, cursor);
        cursor += chunk.length;
      }

      return buffer;
    }

    static fromBinary(buffer: Buffer): Trie {
      let cursor = 0;
      const magic = buffer.readUInt32LE(cursor);
      cursor += 4;
      if (magic !== 0x54524945) {
        throw new Error("Invalid trie file");
      }
      const version = buffer.readUInt32LE(cursor);
      cursor += 4;
      if (version !== 1) {
        throw new Error(`Unsupported trie version: ${version}`);
      }
      const nodeCount = buffer.readUInt32LE(cursor);
      cursor += 4;
      const edgeCount = buffer.readUInt32LE(cursor);
      cursor += 4;
      const labelBytes = buffer.readUInt32LE(cursor);
      cursor += 4;

      const nodes: TrieNode[] = new Array(nodeCount);
      const nodeMeta: { firstEdge: number; edgeCount: number }[] = new Array(
        nodeCount
      );

      for (let i = 0; i < nodeCount; i += 1) {
        const firstEdge = buffer.readUInt32LE(cursor);
        cursor += 4;
        const edgesForNode = buffer.readUInt32LE(cursor);
        cursor += 4;
        const isEnd = buffer.readUInt32LE(cursor);
        cursor += 4;

        const node = new TrieNode();
        node.isEndOfWord = isEnd === 1;
        nodes[i] = node;
        nodeMeta[i] = { firstEdge, edgeCount: edgesForNode };
      }

      const edges: { labelOffset: number; labelLength: number; childIndex: number }[] =
        new Array(edgeCount);
      for (let i = 0; i < edgeCount; i += 1) {
        const labelOffset = buffer.readUInt32LE(cursor);
        cursor += 4;
        const labelLength = buffer.readUInt32LE(cursor);
        cursor += 4;
        const childIndex = buffer.readUInt32LE(cursor);
        cursor += 4;
        edges[i] = { labelOffset, labelLength, childIndex };
      }

      const labelsStart = cursor;
      for (let i = 0; i < nodeCount; i += 1) {
        const node = nodes[i];
        const { firstEdge, edgeCount: edgesForNode } = nodeMeta[i];
        for (let j = 0; j < edgesForNode; j += 1) {
          const edge = edges[firstEdge + j];
          const labelStart = labelsStart + edge.labelOffset;
          const labelEnd = labelStart + edge.labelLength;
          const label = buffer.subarray(labelStart, labelEnd).toString("utf8");
          node.children.set(label, nodes[edge.childIndex]);
        }
      }

      return new Trie(nodes[0]);
    }
  }
  
