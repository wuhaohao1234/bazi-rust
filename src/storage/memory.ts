import type { CacheStats, Profile } from "../engine/types";

const P = "bazi:profiles";
const C = "bazi:cache";

function read<T>(key: string, fallback: T): T {
  try {
    const s = localStorage.getItem(key);
    return s ? (JSON.parse(s) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

/** 无 IndexedDB 的极端环境兜底（一般不触发）。 */
export const memoryAdapter = {
  kind: "memory" as const,
  async init() {},
  async listProfiles(): Promise<Profile[]> {
    return read<Profile[]>(P, []).sort((a, b) => b.updatedAt - a.updatedAt);
  },
  async saveProfile(p: Profile) {
    const list = read<Profile[]>(P, []).filter((x) => x.id !== p.id);
    list.push(p);
    write(P, list);
  },
  async deleteProfile(id: string) {
    write(P, read<Profile[]>(P, []).filter((x) => x.id !== id));
  },
  async getChartCache(key: string): Promise<string | null> {
    const map = read<Record<string, string>>(C, {});
    return map[key] ?? null;
  },
  async putChartCache(key: string, payload: string) {
    const map = read<Record<string, string>>(C, {});
    map[key] = payload;
    write(C, map);
  },
  async cacheStats(): Promise<CacheStats> {
    const map = read<Record<string, string>>(C, {});
    const values = Object.values(map);
    return { entries: values.length, hits: 0, bytes: values.reduce((n, p) => n + p.length, 0) };
  },
  async clearCache() {
    write(C, {});
  },
};
