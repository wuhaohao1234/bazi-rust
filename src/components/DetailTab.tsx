import type { ChartData } from "../engine/types";
import { bgClass, charClass, elementClass } from "../lib/format";

export function DetailTab({ chart }: { chart: ChartData }) {
  const st = chart.strength;
  const maxPct = Math.max(...chart.elements.map((e) => e.percent), 1);

  const TEN_GODS = ["比肩", "劫财", "食神", "伤官", "偏财", "正财", "七杀", "正官", "偏印", "正印"];
  const tgCount = (() => {
    const m = new Map<string, number>(TEN_GODS.map((g) => [g, 0]));
    chart.pillars.forEach((p) => {
      if (p.key !== "day") m.set(p.stemTenGod, (m.get(p.stemTenGod) ?? 0) + 1);
      p.hidden.forEach((h) => m.set(h.tenGod, (m.get(h.tenGod) ?? 0) + 1));
    });
    return TEN_GODS.map((g) => ({ god: g, count: m.get(g) ?? 0 }));
  })();

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="card card-pad">
        <div className="section-title" style={{ marginBottom: 14 }}>
          五行分布
        </div>
        {chart.elements.map((e) => (
          <div className="stat-row" key={e.element}>
            <div className={`nm ${elementClass(e.element)}`}>{e.element}</div>
            <div className="bar">
              <i
                className={bgClass(e.element)}
                style={{ width: `${(e.percent / maxPct) * 100}%` }}
              />
            </div>
            <div className="pct">
              {e.percent}% · {e.score}
            </div>
          </div>
        ))}
        <div className="muted" style={{ marginTop: 10, lineHeight: 1.9 }}>
          计分口径：四柱天干各 1 分；地支藏干按本气 1.0、中气 0.45、余气 0.25 计，月支 ×1.5 加权。
        </div>
      </div>

      <div className="card card-pad">
        <div className="section-title" style={{ marginBottom: 14 }}>
          旺衰判断
        </div>
        <div className="strength-line">
          <div className="strength-label">{st.label}</div>
          <div className="muted">同党占比 {(st.score * 100).toFixed(1)}%</div>
        </div>
        <div className="chip-list" style={{ marginTop: 12 }}>
          <span className="muted" style={{ alignSelf: "center", marginRight: 4 }}>
            同党
          </span>
          {st.sameParty.map((x) => (
            <span className={`chip ${elementClass(x)}`} key={`s-${x}`}>
              {x}
            </span>
          ))}
          <span className="muted" style={{ alignSelf: "center", margin: "0 4px" }}>
            异党
          </span>
          {st.otherParty.map((x) => (
            <span className={`chip ${elementClass(x)}`} key={`o-${x}`}>
              {x}
            </span>
          ))}
        </div>
        <div style={{ marginTop: 14, lineHeight: 1.9, color: "var(--ink-2)" }}>{st.advice}</div>
        <div className="muted" style={{ marginTop: 8 }}>
          注：此处仅为「同党 / 异党」加权占比的简化估算，用于快速定位身强身弱，不等于专业旺衰量化；
          真正取用仍需看月令深浅、透干、通根、调候与格局。
        </div>
      </div>

      <div className="card card-pad">
        <div className="section-title" style={{ marginBottom: 14 }}>
          十神分布
        </div>
        <div className="tg-grid">
          {tgCount.map((t) => (
            <div className={`tg-cell ${t.count === 0 ? "zero" : ""}`} key={t.god}>
              <b>{t.god}</b>
              <i>{t.count}</i>
            </div>
          ))}
        </div>
        <div className="muted" style={{ marginTop: 10, lineHeight: 1.9 }}>
          统计口径：四柱天干（日主本身不计）+ 十二地支全部藏干；同一柱多个藏干按个数计，不做旺衰加权。
        </div>
      </div>

      <div className="card card-pad">
        <div className="section-title" style={{ marginBottom: 14 }}>
          神煞分柱
        </div>
        <div className="ss-by-pillar">
          {chart.pillars.map((p) => (
            <div className="ss-col" key={`ssc-${p.key}`}>
              <div className="ss-col-head">
                {p.label}·{p.stem}
                {p.branch}
              </div>
              {p.shenSha.length === 0 && <span className="ss-empty">无</span>}
              {p.shenSha.map((s) => (
                <span className="ss-item" key={`${p.key}-${s}`}>
                  {s}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="card card-pad">
        <div className="section-title" style={{ marginBottom: 14 }}>
          神煞总览
        </div>
        <div className="chip-list">
          {chart.shenShaSummary.length === 0 && <span className="muted">无</span>}
          {chart.shenShaSummary.map((s) => (
            <span className="chip" key={s}>
              {s}
            </span>
          ))}
        </div>
      </div>

      <div className="card card-pad">
        <div className="section-title" style={{ marginBottom: 14 }}>
          小运（未起运前 / 逐岁）
        </div>
        <div className="chip-list">
          {chart.luck.xiaoYun.map((x) => (
            <span className="chip" key={`${x.age}-${x.ganZhi}`} style={{ display: "flex", gap: 6 }}>
              <span className="muted">{x.age} 岁</span>
              <span className="serif" style={{ fontSize: 14 }}>
                <span className={charClass(x.ganZhi[0])}>{x.ganZhi[0]}</span>
                <span className={charClass(x.ganZhi[1])}>{x.ganZhi[1]}</span>
              </span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
