/**
 * Graphic Novel Studio - IndexedDB Storage for Project Assets
 * Provides persistent, high-capacity client storage for image assets (characters, backgrounds, props, SFX)
 */

const DB_NAME = 'GraphicNovelStudioDB';
const DB_VERSION = 1;
const STORE_NAME = 'assets';

let dbInstance = null;

/**
 * Open or initialize the IndexedDB instance
 */
export function openDB() {
  if (dbInstance) return Promise.resolve(dbInstance);

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('projectId', 'projectId', { unique: false });
        store.createIndex('category', 'category', { unique: false });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };

    request.onsuccess = (event) => {
      dbInstance = event.target.result;
      resolve(dbInstance);
    };

    request.onerror = (event) => {
      console.error('IndexedDB error:', event.target.error);
      reject(event.target.error);
    };
  });
}

/**
 * Save an asset record to IndexedDB
 */
export async function saveAsset(asset) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.put(asset);

    request.onsuccess = () => resolve(asset);
    request.onerror = (e) => reject(e.target.error);
  });
}

/**
 * Get all assets for a given project
 */
export async function getProjectAssets(projectId) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const index = store.index('projectId');
    const request = index.getAll(IDBKeyRange.only(projectId));

    request.onsuccess = () => {
      // Sort newest first
      const items = request.result || [];
      items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      resolve(items);
    };
    request.onerror = (e) => reject(e.target.error);
  });
}

/**
 * Delete an asset by its ID
 */
export async function deleteAsset(assetId) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.delete(assetId);

    request.onsuccess = () => resolve(true);
    request.onerror = (e) => reject(e.target.error);
  });
}

/**
 * Delete all assets associated with a project (cleanup on project deletion)
 */
export async function deleteProjectAssets(projectId) {
  const assets = await getProjectAssets(projectId);
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    let count = 0;
    if (assets.length === 0) {
      resolve(true);
      return;
    }
    assets.forEach(asset => {
      store.delete(asset.id);
      count++;
      if (count === assets.length) {
        resolve(true);
      }
    });
  });
}
