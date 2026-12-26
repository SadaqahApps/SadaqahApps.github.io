/**
 * IndexedDB durable storage mirroring Android Room daily_dhikr_db (5 stores)
 * plus custom_backgrounds for user-uploaded theme images (avoids localStorage quota).
 */
const DB_NAME = 'daily_dhikr_web_db';
const DB_VERSION = 1;

let dbPromise = null;

export function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('bookmarks')) {
        db.createObjectStore('bookmarks', { keyPath: 'dhikrId' });
      }
      if (!db.objectStoreNames.contains('custom_folders')) {
        db.createObjectStore('custom_folders', { keyPath: 'id', autoIncrement: true });
      }
      if (!db.objectStoreNames.contains('custom_dhikrs')) {
        db.createObjectStore('custom_dhikrs', { keyPath: 'id', autoIncrement: true });
      }
      if (!db.objectStoreNames.contains('daily_progress')) {
        db.createObjectStore('daily_progress', { keyPath: ['dateKey', 'dhikrId'] });
      }
      if (!db.objectStoreNames.contains('streak_records')) {
        db.createObjectStore('streak_records', { keyPath: 'dateKey' });
      }
      if (!db.objectStoreNames.contains('custom_backgrounds')) {
        db.createObjectStore('custom_backgrounds', { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function reqToPromise(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getAll(storeName) {
  const db = await openDb();
  const tx = db.transaction(storeName, 'readonly');
  return reqToPromise(tx.objectStore(storeName).getAll());
}

export async function put(storeName, record) {
  const db = await openDb();
  const tx = db.transaction(storeName, 'readwrite');
  const res = await reqToPromise(tx.objectStore(storeName).put(record));
  return res;
}

export async function remove(storeName, key) {
  const db = await openDb();
  const tx = db.transaction(storeName, 'readwrite');
  await reqToPromise(tx.objectStore(storeName).delete(key));
}

export async function getOne(storeName, key) {
  const db = await openDb();
  const tx = db.transaction(storeName, 'readonly');
  return reqToPromise(tx.objectStore(storeName).get(key));
}

export async function clearStore(storeName) {
  const db = await openDb();
  const tx = db.transaction(storeName, 'readwrite');
  await reqToPromise(tx.objectStore(storeName).clear());
}

export async function exportAllData(prefs) {
  const [bookmarks, customFolders, customDhikrs, dailyProgress, streakRecords] = await Promise.all([
    getAll('bookmarks'),
    getAll('custom_folders'),
    getAll('custom_dhikrs'),
    getAll('daily_progress'),
    getAll('streak_records'),
  ]);
  return {
    format: 'daily-dhikr-web-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    note: 'Web-only backup created by Daily Dhikr Web App (distinct from the Android app).',
    prefs,
    tables: {
      bookmarks,
      custom_folders: customFolders,
      custom_dhikrs: customDhikrs,
      daily_progress: dailyProgress,
      streak_records: streakRecords,
    },
  };
}

export async function importAllData(payload) {
  if (!payload || payload.format !== 'daily-dhikr-web-backup' || !payload.tables) {
    throw new Error('Invalid Daily Dhikr Web backup file.');
  }
  const db = await openDb();
  const storeNames = ['bookmarks', 'custom_folders', 'custom_dhikrs', 'daily_progress', 'streak_records'];
  for (const name of storeNames) {
    const rows = payload.tables[name];
    if (!Array.isArray(rows)) continue;
    const tx = db.transaction(name, 'readwrite');
    const store = tx.objectStore(name);
    await reqToPromise(store.clear());
    for (const row of rows) {
      await reqToPromise(store.put(row));
    }
  }
  return payload.prefs || null;
}

export async function requestPersistentStorage() {
  try {
    if (navigator.storage && navigator.storage.persist) {
      return await navigator.storage.persist();
    }
  } catch {
    // Ignore
  }
  return false;
}
