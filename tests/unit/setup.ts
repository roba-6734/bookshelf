import 'fake-indexeddb/auto';
import { Blob as NodeBlob } from 'node:buffer';

// jsdom's Blob doesn't survive structured cloning (fake-indexeddb stores a
// husk without arrayBuffer). Node's Blob does, like a browser's.
globalThis.Blob = NodeBlob as unknown as typeof Blob;
