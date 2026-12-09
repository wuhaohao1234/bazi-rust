import type { CacheStats, Profile } from "../engine/types";

const PROFILES = "bazi_profiles";
const CACHE = "bazi_chart_cache";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("bazi-studio", 2);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PROFILES)) {
        db.createObjectStore(PROFILES, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(CACHE)) {
        db.createObjectStore(CACHE, { keyPath: "key" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(db: IDBDatabase, store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const req = fn(t.objectStore(store));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export const idbAdapter = {
  kind: "indexeddb" as const,
  async init() {
    await openDb();
  },
  async listProfiles(): Promise<Profile[]> {
    const db = await openDb();
    const all = await tx<Profile[]>(db, PROFILES, "readonly", (s) => s.getAll() as IDBRequest<Profile[]>);
    return (all || []).sort((a, b) => b.updatedAt - a.updatedAt);
  },
  async saveProfile(p: Profile) {
    const db = await openDb();
    await tx(db, PROFILES, "readwrite", (s) => s.put(p));
  },
  async deleteProfile(id: string) {
    const db = await openDb();
    await tx(db, PROFILES, "readwrite", (s) => s.delete(id));
  },
  async getChartCache(key: string): Promise<string | null> {
    const db = await openDb();
    const row = await tx<{ key: string; payload: string } | undefined>(db, CACHE, "readonly", (s) => s.get(key));
    if (!row) return null;
    await tx(db, CACHE, "readwrite", (s) =>
      s.put({ ...row, hits: ((row as any).hits || 0) + 1 }),
    );
    return row.payload;
  },
  async putChartCache(key: string, payload: string) {
    const db = await openDb();
    await tx(db, CACHE, "readwrite", (s) =>
      s.put({ key, payload, createdAt: Date.now(), hits: 0 }),
    );
  },
  async cacheStats(): Promise<CacheStats> {
    const db = await openDb();
    const rows = await tx<any[]>(db, CACHE, "readonly", (s) => s.getAll() as IDBRequest<any[]>);
    const payloads = (rows || []).map((r) => r.payload as string);
    return {
      entries: payloads.length,
      hits: (rows || []).reduce((n, r) => n + (r.hits || 0), 0),
      bytes: payloads.reduce((n, p) => n + new Blob([p]).size, 0),
    };
  },
  async clearCache() {
    const db = await openDb();
    await tx(db, CACHE, "readwrite", (s) => s.clear());
  },
};
