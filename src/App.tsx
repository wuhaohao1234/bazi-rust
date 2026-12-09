import { useEffect, useRef, useState } from "react";
import { BasicTab } from "./components/BasicTab";
import { CacheTab } from "./components/CacheTab";
import { ChartBoard } from "./components/ChartBoard";
import { DetailTab } from "./components/DetailTab";
import { DEFAULT_INPUT, InputDialog } from "./components/InputDialog";
import { NotesTab } from "./components/NotesTab";
import { Sidebar } from "./components/Sidebar";
import { computeChart, engineVersion, isChartFresh } from "./engine";
import type { ChartData, ChartInput, Profile } from "./engine/types";
import { storage } from "./storage";

type Tab = "basic" | "chart" | "detail" | "notes" | "cache";

const TABS: { k: Exclude<Tab, "cache">; t: string }[] = [
  { k: "basic", t: "基本信息" },
  { k: "chart", t: "基本命盘" },
  { k: "detail", t: "专业细盘" },
  { k: "notes", t: "断事笔记" },
];

function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "p-" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export default function App() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [chart, setChart] = useState<ChartData | null>(null);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("chart");
  const [meta, setMeta] = useState<{ cache: "hit" | "miss"; elapsed: number } | null>(null);
  const [dyIdx, setDyIdx] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [version, setVersion] = useState("…");
  const [cacheTick, setCacheTick] = useState(0);
  const booted = useRef(false);
  const healCount = useRef(0);

  const current = profiles.find((p) => p.id === currentId) ?? null;
  const storageLabel = storage.kind === "sqlite" ? "SQLite 本地库" : "IndexedDB";

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    void boot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 数据升级自愈：内存里的命盘如果还是旧结构（缺流月/藏干/刑冲合害），自动重算一次
  useEffect(() => {
    if (!chart || busy) return;
    if (isChartFresh(chart)) return;
    if (healCount.current >= 2) return;
    const p = profiles.find((x) => x.id === currentId);
    if (!p) return;
    healCount.current += 1;
    void openProfile(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chart, busy, currentId, profiles]);

  async function boot() {
    try {
      await storage.init();
      const list = await storage.listProfiles();
      setProfiles(list);
      setVersion(await engineVersion());
      if (list.length > 0) {
        await openProfile(list[0]);
      } else {
        await run({ ...DEFAULT_INPUT, name: "示例命造" }, undefined, true);
      }
    } catch (e: any) {
      setErr(e?.message ?? String(e));
    }
  }

  async function run(input: ChartInput, existing?: Profile, quiet = false) {
    setBusy(true);
    setErr(null);
    try {
      const res = await computeChart(input);
      setChart(res.chart);
      setMeta({ cache: res.cache, elapsed: res.elapsed });
      const cur = res.chart.luck.daYun.findIndex((d) => d.current);
      setDyIdx(cur >= 0 ? cur : 0);

      const id = existing?.id ?? uuid();
      const profile: Profile = {
        id,
        name: input.name.trim() || "未命名",
        gender: input.gender,
        input,
        note: existing?.note ?? "",
        chartJson: JSON.stringify(res.chart),
        updatedAt: Date.now(),
      };
      await storage.saveProfile(profile);
      setProfiles(await storage.listProfiles());
      setCurrentId(id);
      if (!quiet) setTab("chart");
    } catch (e: any) {
      setErr(e?.message ?? String(e));
    } finally {
      setBusy(false);
    }
  }

  async function openProfile(p: Profile) {
    if (p.chartJson) {
      try {
        const c = JSON.parse(p.chartJson) as ChartData;
        // 结构不全（旧版写入的 chartJson）就重算
        if (!isChartFresh(c)) throw new Error("stale");
        setChart(c);
        setMeta({ cache: "hit", elapsed: 0 });
        const cur = c.luck.daYun.findIndex((d) => d.current);
        setDyIdx(cur >= 0 ? cur : 0);
        setCurrentId(p.id);
        return;
      } catch {
        /* 缓存损坏则重算 */
      }
    }
    await run(p.input, p);
  }

  async function saveNote(text: string) {
    if (!current) return;
    const np: Profile = { ...current, note: text };
    await storage.saveProfile(np);
    setProfiles((list) => list.map((x) => (x.id === np.id ? np : x)));
  }

  async function removeProfile(id: string) {
    if (!confirm("删除这个命主档案？其排盘缓存也会一起消失。")) return;
    await storage.deleteProfile(id);
    const list = await storage.listProfiles();
    setProfiles(list);
    if (currentId === id) {
      setCurrentId(null);
      setChart(null);
      setMeta(null);
    }
  }

  async function clearCache() {
    await storage.clearCache();
    setCacheTick((t) => t + 1);
  }

  function openNew() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit() {
    setEditing(current);
    setDialogOpen(true);
  }

  return (
    <div className="shell">
      <Sidebar
        profiles={profiles}
        currentId={currentId}
        storageLabel={storageLabel}
        engineVersion={version}
        onSelect={(p) => void openProfile(p)}
        onDelete={(id) => void removeProfile(id)}
        onNew={openNew}
        onOpenCache={() => setTab("cache")}
        cacheActive={tab === "cache"}
        onBackToChart={() => setTab(chart ? "chart" : "basic")}
      />

      <div className="main">
        <div className="topbar">
          <div className="tabs">
            {chart &&
              TABS.map((t) => (
                <div
                  key={t.k}
                  className={`tab ${tab === t.k ? "active" : ""}`}
                  onClick={() => setTab(t.k)}
                >
                  {t.t}
                </div>
              ))}
            {tab === "cache" && <div className="tab active">缓存管理</div>}
          </div>
          <div className="spacer" />
          {meta && (
            <span className={`badge ${meta.cache === "hit" ? "green" : "blue"}`}>
              {meta.cache === "hit" ? "缓存命中" : "实时计算"} · {meta.elapsed.toFixed(1)} ms
            </span>
          )}
          {current && (
            <button className="btn sm" onClick={openEdit}>
              编辑命造
            </button>
          )}
          <button className="btn primary" onClick={openNew}>
            ＋ 新建排盘
          </button>
        </div>

        <div className="content">
          {err && (
            <div className="error-box" style={{ marginBottom: 16 }}>
              {err}
            </div>
          )}

          {busy && <div className="loading">正在排盘…</div>}

          {!busy && tab === "cache" && (
            <CacheTab
              profiles={profiles}
              currentId={currentId}
              refreshKey={cacheTick}
              onClear={clearCache}
              onSelect={(p) => void openProfile(p)}
            />
          )}

          {!busy && tab !== "cache" && chart && (
            <>
              {tab === "basic" && <BasicTab chart={chart} />}
              {tab === "chart" && (
                <ChartBoard chart={chart} selectedDy={dyIdx} onSelectDy={setDyIdx} />
              )}
              {tab === "detail" && <DetailTab chart={chart} />}
              {tab === "notes" && (
                <NotesTab note={current?.note ?? ""} disabled={!current} onSave={saveNote} />
              )}
            </>
          )}

          {!busy && tab !== "cache" && !chart && (
            <div className="empty">
              <img
                className="empty-logo"
                src={`${import.meta.env.BASE_URL}logo.png`}
                alt="玄枢八字"
                draggable={false}
              />
              <div style={{ marginBottom: 18 }}>还没有命盘。新建一个命造，或从左侧档案里选一位。</div>
              <button className="btn primary" onClick={openNew}>
                开始排盘
              </button>
            </div>
          )}
        </div>
      </div>

      <InputDialog
        open={dialogOpen}
        initial={editing}
        onClose={() => setDialogOpen(false)}
        onSubmit={(input) => {
          setDialogOpen(false);
          void run(input, editing ?? undefined);
        }}
      />
    </div>
  );
}
