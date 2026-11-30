import {
  BENCHMARK_SITES_DATASET,
  SPEC_KNOWLEDGE,
  THREAT_CORPUS,
  type PassportReport
} from '@touchstone/core';

const DB_NAME = 'touchstone_intel_db';
const DB_VERSION = 1;
const STORE_PASSPORTS = 'passports';
const LS_FALLBACK_KEY = 'touchstone_intel_passports_v1';

export interface StoredIntelRecord {
  id: string;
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
      if (!db.objectStoreNames.contains(STORE_PASSPORTS)) {
        db.createObjectStore(STORE_PASSPORTS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function savePassportToIntelDb(report: PassportReport): Promise<void> {
  const record: StoredIntelRecord = {
    id: `${report.targetUrl}::${report.checkedAt}`,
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

export async function listIntelPassports(): Promise<StoredIntelRecord[]> {
  try {
    const db = await openDb();
    const items = await new Promise<StoredIntelRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_PASSPORTS, 'readonly');
      const req = tx.objectStore(STORE_PASSPORTS).getAll();
      req.onsuccess = () => resolve((req.result as StoredIntelRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return items.sort((a, b) => b.checkedAt.localeCompare(a.checkedAt));
  } catch {
    try {
      return JSON.parse(localStorage.getItem(LS_FALLBACK_KEY) || '[]') as StoredIntelRecord[];
    } catch {
      return [];
    }
  }
}

export async function clearIntelDatabase(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PASSPORTS, 'readwrite');
      tx.objectStore(STORE_PASSPORTS).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
  localStorage.removeItem(LS_FALLBACK_KEY);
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
