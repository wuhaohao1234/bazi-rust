import { storage } from "../storage";
import { isDesktop } from "./platform";
import { computeChartJson, wasmReady } from "./wasmLoader";
import type { ChartData, ChartInput } from "./types";

export { isDesktop };

/** 缓存版本：引擎输出结构一变就升级，旧缓存自动失效，不会把半截数据糊到页面上。 */
const CACHE_VERSION = "v3";

/** 缓存键：把「影响排盘结果」的字段全部纳入，避免设置不同却命中同一条缓存。 */
export function cacheKey(input: ChartInput): string {
  const fields: (string | number | boolean)[] = [
    CACHE_VERSION,
    input.calendar,
    input.year,
    input.month,
    input.day,
    input.hour,
    input.minute,
    input.isLeapMonth,
    input.gender,
    Number(input.longitude.toFixed(3)),
    Number(input.timezone),
    input.useTrueSolar,
    input.ziRule,
    input.currentYear,
  ];
  return "bazi:" + fields.join("|");
}

/** 结构完整性校验：字段缺失（老版本写入的缓存）一律当作未命中。 */
export function isChartFresh(c: ChartData | null | undefined): boolean {
  if (!c) return false;
  const dy = c.luck?.daYun?.[0];
  const yn = dy?.years?.[0];
  return (
    Array.isArray(c.branchRelations) &&
    Array.isArray(dy?.hidden) &&
    Array.isArray(dy?.relations) &&
    Array.isArray(yn?.hidden) &&
    Array.isArray(yn?.relations) &&
    Array.isArray(yn?.months) &&
    yn.months.length === 12 &&
    Array.isArray(yn.months[0]?.relations)
  );
}

export interface ComputeResult {
  chart: ChartData;
  cache: "hit" | "miss";
  elapsed: number;
}

/** 统一的排盘入口：桌面走 Tauri 命令（原生），网页走 WASM，逻辑同源。 */
export async function computeChart(input: ChartInput): Promise<ComputeResult> {
  const t0 = performance.now();
  const key = cacheKey(input);

  const cached = await storage.getChartCache(key);
  if (cached) {
    try {
      const parsed = JSON.parse(cached) as ChartData;
      if (isChartFresh(parsed)) {
        return {
          chart: parsed,
          cache: "hit",
          elapsed: performance.now() - t0,
        };
      }
    } catch {
      /* 缓存损坏则重算 */
    }
  }

  const payload = JSON.stringify(input);
  let raw: string;

  if (isDesktop()) {
    const { invoke } = await import("@tauri-apps/api/core");
    raw = await invoke<string>("compute_chart", { inputJson: payload });
  } else {
    raw = await computeChartJson(payload);
  }

  const parsed = JSON.parse(raw) as { ok: boolean; data?: ChartData; error?: string };
  if (!parsed.ok || !parsed.data) {
    throw new Error(parsed.error || "排盘失败");
  }

  parsed.data.elapsedMs = performance.now() - t0;
  await storage.putChartCache(key, JSON.stringify(parsed.data));

  return { chart: parsed.data, cache: "miss", elapsed: performance.now() - t0 };
}

export async function engineVersion(): Promise<string> {
  if (isDesktop()) return "native (tauri)";
  return (await wasmReady()) ? "rust wasm" : "wasm 未构建";
}
