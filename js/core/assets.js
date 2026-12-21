/**
 * Unified Asset Registry (P0):
 * - Tracks stable ID, schemaVersion, source, license, kind, dimensions, dependencies
 * - Stores binary/dataURL payloads in IndexedDB when available (falls back to memory Map)
 * - Keeps lightweight metadata inside state.assetsMeta for localStorage & JSON manifests
 */
const DB_NAME = 'cavedu-game-assets-v1';
const STORE_NAME = 'blobs';
const memoryStore = new Map();

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

export function makeAssetId(prefix = 'asset') {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function createAssetRecord({
  id = makeAssetId('ast'),
  name = 'untitled',
  kind = 'image',
  source = 'local-user',
  license = 'user-provided / CC0',
  width = 0,
  height = 0,
  dependencies = [],
  preview = '',
  mimeType = 'image/png'
}) {
  return {
    id,
    schemaVersion: 1,
    name: String(name).slice(0, 80),
    kind,
    source,
    license,
    mimeType,
    width: Number(width) || 0,
    height: Number(height) || 0,
    dependencies: Array.isArray(dependencies) ? dependencies.slice(0, 20) : [],
    preview: typeof preview === 'string' && preview.length < 40000 ? preview : '',
    createdAt: new Date().toISOString()
  };
}

export async function putAssetBlob(id, data) {
  memoryStore.set(id, data);
  const db = await openDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(data, id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function getAssetBlob(id) {
  if (memoryStore.has(id)) return memoryStore.get(id);
  const db = await openDB();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => {
        if (req.result !== undefined) memoryStore.set(id, req.result);
        resolve(req.result ?? null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function registerAsset(state, meta) {
  const record = createAssetRecord(meta);
  if (!Array.isArray(state.assetsMeta)) state.assetsMeta = [];
  const idx = state.assetsMeta.findIndex((a) => a.id === record.id);
  if (idx >= 0) state.assetsMeta[idx] = record;
  else state.assetsMeta.unshift(record);
  state.assetsMeta = state.assetsMeta.slice(0, 50);
  return record;
}

export function exportManifest(state) {
  return {
    format: 'cavedu-asset-manifest-v1',
    project: state.name,
    schemaVersion: state.v,
    exportedAt: new Date().toISOString(),
    assets: (state.assetsMeta || []).map((a) => ({
      id: a.id,
      name: a.name,
      kind: a.kind,
      source: a.source,
      license: a.license,
      mimeType: a.mimeType,
      width: a.width,
      height: a.height,
      dependencies: a.dependencies,
      createdAt: a.createdAt
    }))
  };
}
