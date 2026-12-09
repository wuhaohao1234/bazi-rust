import { useEffect, useState } from "react";
import { storage } from "../storage";
import type { CacheStats, Profile } from "../engine/types";
import { fmtBytes, fmtDateTime, fmtTime } from "../lib/format";

interface Props {
  profiles: Profile[];
  currentId: string | null;
  refreshKey: number;
  onClear: () => Promise<void>;
  onSelect: (p: Profile) => void;
}

export function CacheTab({ profiles, currentId, refreshKey, onClear, onSelect }: Props) {
  const [stats, setStats] = useState<CacheStats | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    storage.cacheStats().then((s) => alive && setStats(s));
    return () => {
      alive = false;
    };
  }, [refreshKey]);

  async function clear() {
    if (!confirm("确认清空所有已缓存的排盘结果？命主档案与笔记不会被删除。")) return;
    setBusy(true);
    await onClear();
    setStats(await storage.cacheStats());
    setBusy(false);
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="card card-pad">
        <div style={{ display: "flex", alignItems: "center", marginBottom: 16 }}>
          <div className="section-title">缓存状态</div>
          <div className="spacer" />
          <button className="btn sm" onClick={clear} disabled={busy}>
            清空排盘缓存
          </button>
        </div>
        <div className="stat-cards">
          <div className="card stat-card">
            <div className="n">{stats?.entries ?? "—"}</div>
            <div className="l">缓存条目</div>
          </div>
          <div className="card stat-card">
            <div className="n">{stats?.hits ?? "—"}</div>
            <div className="l">缓存命中次数</div>
          </div>
          <div className="card stat-card">
            <div className="n">{stats ? fmtBytes(stats.bytes) : "—"}</div>
            <div className="l">占用空间</div>
          </div>
        </div>
        <div className="muted" style={{ marginTop: 14, lineHeight: 1.9 }}>
          缓存键由「历法 + 出生时间 + 性别 + 经度 + 时区 + 真太阳时开关 + 子时规则」组合而成，
          同一命造重复排盘会直接命中缓存；修改任一影响结果的参数都会生成新条目，不会互相污染。
        </div>
      </div>

      <div className="card card-pad">
        <div className="section-title" style={{ marginBottom: 12 }}>
          命主档案（{profiles.length}）
        </div>
        {profiles.length === 0 && <div className="muted">暂无档案。</div>}
        <div>
          {profiles.map((p) => (
            <div
              key={p.id}
              className="info-row"
              style={{ cursor: "pointer" }}
              onClick={() => onSelect(p)}
            >
              <div className="k" style={{ width: 130, flex: "0 0 130px" }}>
                {p.name || "未命名"}
                {p.id === currentId ? " · 当前" : ""}
              </div>
              <div className="v" style={{ flex: 1 }}>
                {p.gender} ·{" "}
                {fmtDateTime(p.input.year, p.input.month, p.input.day, p.input.hour, p.input.minute)}
              </div>
              <div className="muted">更新于 {fmtTime(p.updatedAt)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
