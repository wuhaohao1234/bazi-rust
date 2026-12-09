import type { CacheStats, Profile } from "../engine/types";
import { isDesktop } from "../engine/platform";
import { memoryAdapter } from "./memory";
import { idbAdapter } from "./idb";
import { tauriAdapter } from "./tauri";

export interface StorageAdapter {
  kind: "sqlite" | "indexeddb" | "memory";
  init(): Promise<void>;
  listProfiles(): Promise<Profile[]>;
  saveProfile(p: Profile): Promise<void>;
  deleteProfile(id: string): Promise<void>;
  getChartCache(key: string): Promise<string | null>;
  putChartCache(key: string, payload: string): Promise<void>;
  cacheStats(): Promise<CacheStats>;
  clearCache(): Promise<void>;
}

function pick(): StorageAdapter {
  if (isDesktop()) return tauriAdapter;
  if (typeof indexedDB !== "undefined") return idbAdapter;
  return memoryAdapter;
}

export const storage: StorageAdapter = pick();
