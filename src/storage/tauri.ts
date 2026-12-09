import type { CacheStats, Profile } from "../engine/types";

export const tauriAdapter = {
  kind: "sqlite" as const,
  async init() {},
  async listProfiles(): Promise<Profile[]> {
    const { invoke } = await import("@tauri-apps/api/core");
    return (await invoke<Profile[]>("list_profiles")) || [];
  },
  async saveProfile(p: Profile) {
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("upsert_profile", { profile: JSON.stringify(p) });
  },
  async deleteProfile(id: string) {
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("delete_profile", { id });
  },
  async getChartCache(key: string): Promise<string | null> {
    const { invoke } = await import("@tauri-apps/api/core");
    return (await invoke<string | null>("cache_get", { key })) ?? null;
  },
  async putChartCache(key: string, payload: string) {
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("cache_put", { key, payload });
  },
  async cacheStats(): Promise<CacheStats> {
    const { invoke } = await import("@tauri-apps/api/core");
    return await invoke<CacheStats>("cache_stats");
  },
  async clearCache() {
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("cache_clear");
  },
};
