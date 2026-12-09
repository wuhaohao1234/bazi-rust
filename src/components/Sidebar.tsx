import type { Profile } from "../engine/types";
import { fmtDateTime } from "../lib/format";

interface Props {
  profiles: Profile[];
  currentId: string | null;
  storageLabel: string;
  engineVersion: string;
  onSelect: (p: Profile) => void;
  onDelete: (id: string) => void;
  onNew: () => void;
  onOpenCache: () => void;
  cacheActive: boolean;
  onBackToChart: () => void;
}

export function Sidebar({
  profiles,
  currentId,
  storageLabel,
  engineVersion,
  onSelect,
  onDelete,
  onNew,
  onOpenCache,
  cacheActive,
  onBackToChart,
}: Props) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <img
          className="seal-logo"
          src={`${import.meta.env.BASE_URL}logo.png`}
          alt="玄枢八字"
          draggable={false}
        />
        <div className="brand-text">
          <div className="t">八字</div>
          <div className="s">RUST ENGINE · 本地版</div>
        </div>
      </div>

      <div className="nav">
        <div className={`nav-item ${cacheActive ? "" : "active"}`} onClick={onBackToChart}>
          <span className="ico">☰</span> 排盘台
        </div>
        <div className={`nav-item ${cacheActive ? "active" : ""}`} onClick={onOpenCache}>
          <span className="ico">◲</span> 缓存管理
        </div>
        <div className="nav-item" onClick={onNew}>
          <span className="ico">＋</span> 新建命造
        </div>
      </div>

      <div className="nav-sep" />
      <div className="side-title">命主档案 · {profiles.length}</div>
      <div className="profile-list">
        {profiles.length === 0 && (
          <div style={{ padding: "10px 12px", fontSize: 12, color: "#8b7c65" }}>
            还没有命主，点「新建命造」开始。
          </div>
        )}
        {profiles.map((p) => (
          <div
            key={p.id}
            className={`profile-item ${p.id === currentId ? "active" : ""}`}
            onClick={() => onSelect(p)}
          >
            <div className="pn">
              <span>{p.name || "未命名"}</span>
              <span
                className="del"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(p.id);
                }}
              >
                删除
              </span>
            </div>
            <div className="pm">
              {p.gender} · {p.input.calendar === "lunar" ? "农历" : "公历"}{" "}
              {fmtDateTime(p.input.year, p.input.month, p.input.day, p.input.hour, p.input.minute)}
            </div>
          </div>
        ))}
      </div>

      <div className="side-foot">
        <div className="row">
          <span>存储</span>
          <span>{storageLabel}</span>
        </div>
        <div className="row">
          <span>引擎</span>
          <span>{engineVersion}</span>
        </div>
        <div className="row">
          <span>数据</span>
          <span>仅存本机，不联网</span>
        </div>
      </div>
    </aside>
  );
}
