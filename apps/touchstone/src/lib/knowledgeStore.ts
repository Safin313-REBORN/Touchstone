import {
  BENCHMARK_SITES_DATASET,
  SPEC_KNOWLEDGE,
  THREAT_CORPUS,
  type PassportReport
} from '@touchstone/core';

const DB_NAME = 'touchstone_intel_db';
const DB_VERSION = 2;
const STORE_PASSPORTS = 'passports';
const LS_FALLBACK_KEY = 'touchstone_intel_passports_v1';

export interface StoredIntelRecord {
  id: string;
  ownerId: string;
  targetUrl: string;
  networkName: string;
  score: number;
  verdict: PassportReport['verdict'];
  checkedAt: string;
  report: PassportReport;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      let store;
      if (!db.objectStoreNames.contains(STORE_PASSPORTS)) {
        store = db.createObjectStore(STORE_PASSPORTS, { keyPath: 'id' });
      } else {
        store = req.transaction!.objectStore(STORE_PASSPORTS);
      }
      if (!store.indexNames.contains('ownerId')) store.createIndex('ownerId', 'ownerId', { unique: false });
      if (!store.indexNames.contains('targetUrl')) store.createIndex('targetUrl', 'targetUrl', { unique: false });
      if (!store.indexNames.contains('checkedAt')) store.createIndex('checkedAt', 'checkedAt', { unique: false });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function savePassportToIntelDb(report: PassportReport, ownerId = 'anonymous'): Promise<void> {
  const record: StoredIntelRecord = {
    id: `${ownerId}::${report.targetUrl}::${report.checkedAt}`,
    ownerId,
    targetUrl: report.targetUrl,
    networkName: report.networkName,
    score: report.score,
    verdict: report.verdict,
    checkedAt: report.checkedAt,
    report
  };

  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PASSPORTS, 'readwrite');
      tx.objectStore(STORE_PASSPORTS).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    try {
      const existing = JSON.parse(localStorage.getItem(LS_FALLBACK_KEY) || '[]') as StoredIntelRecord[];
      const next = [record, ...existing].slice(0, 50);
      localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }
}

export async function listIntelPassports(ownerId = 'anonymous'): Promise<StoredIntelRecord[]> {
  try {
    const db = await openDb();
    const items = await new Promise<StoredIntelRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_PASSPORTS, 'readonly');
      const store = tx.objectStore(STORE_PASSPORTS);
      const req = store.indexNames.contains('ownerId')
        ? store.index('ownerId').getAll(ownerId)
        : store.getAll();
      req.onsuccess = () => resolve((req.result as StoredIntelRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    // Row-Level Security: only return records owned by the active identity
    return items
      .filter((r) => (r.ownerId || 'anonymous') === ownerId)
      .sort((a, b) => b.checkedAt.localeCompare(a.checkedAt));
  } catch {
    try {
      const all = JSON.parse(localStorage.getItem(LS_FALLBACK_KEY) || '[]') as StoredIntelRecord[];
      return all.filter((r) => (r.ownerId || 'anonymous') === ownerId);
    } catch {
      return [];
    }
  }
}

export async function clearIntelDatabase(ownerId?: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PASSPORTS, 'readwrite');
      const store = tx.objectStore(STORE_PASSPORTS);
      if (!ownerId) {
        store.clear();
      } else {
        const req = store.getAll();
        req.onsuccess = () => {
          for (const item of (req.result as StoredIntelRecord[]) || []) {
            if ((item.ownerId || 'anonymous') === ownerId) store.delete(item.id);
          }
        };
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
  if (!ownerId) localStorage.removeItem(LS_FALLBACK_KEY);
}

export async function importIntelDatabaseJson(rawJson: string, ownerId = 'anonymous'): Promise<number> {
  const parsed = JSON.parse(rawJson) as { storedPassports?: StoredIntelRecord[] };
  const list = Array.isArray(parsed.storedPassports) ? parsed.storedPassports : [];
  let count = 0;
  for (const item of list) {
    if (item?.report?.networkName) {
      await savePassportToIntelDb(item.report, ownerId);
      count++;
    }
  }
  return count;
}

export async function exportIntelDatabaseJson(): Promise<string> {
  const passports = await listIntelPassports();
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      specPin: 'e4a8727d5c6807233b8976f28494bbdac7bc1c6e',
      threatSignaturesCount: THREAT_CORPUS.length,
      specRulesCount: SPEC_KNOWLEDGE.length,
      benchmarksCount: BENCHMARK_SITES_DATASET.length,
      storedPassports: passports,
      benchmarks: BENCHMARK_SITES_DATASET
    },
    null,
    2
  );
}
