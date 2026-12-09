import { useEffect, useMemo, useState } from "react";
import type { ChartData } from "../engine/types";
import { charClass, fmtDateTime } from "../lib/format";

interface Props {
  chart: ChartData;
  selectedDy: number;
  onSelectDy: (i: number) => void;
}

const TEN_GODS = ["比肩", "劫财", "食神", "伤官", "偏财", "正财", "七杀", "正官", "偏印", "正印"];

function relTone(kind: string): string {
  if (kind === "六冲") return "chong";
  if (kind === "相刑" || kind === "自刑") return "xing";
  if (kind === "六合" || kind === "三合") return "he";
  if (kind === "三会") return "hui";
  return "other";
}

export function ChartBoard({ chart, selectedDy, onSelectDy }: Props) {
  const dy = chart.luck.daYun[selectedDy] ?? chart.luck.daYun[0];
  const solar = chart.solar;
  const [selYear, setSelYear] = useState<number | null>(null);
  const [selMonth, setSelMonth] = useState(0);

  // 换大运时，把流年选择落到当前年（或该运第一年）
  useEffect(() => {
    const y = dy.years.find((x) => x.current) ?? dy.years[0];
    setSelYear(y ? y.year : null);
  }, [dy.ganZhi, dy.startYear]);

  const curYear = dy.years.find((y) => y.year === selYear) ?? dy.years[0];
  const months = curYear?.months ?? [];
  const curMonth = months.find((m) => m.index === selMonth) ?? months[0];

  useEffect(() => {
    setSelMonth(0);
  }, [curYear?.year]);

  // 十神统计：四柱天干（去掉日柱元男）+ 全部藏干
  const tenGodStats = useMemo(() => {
    const map = new Map<string, number>();
    TEN_GODS.forEach((g) => map.set(g, 0));
    chart.pillars.forEach((p) => {
      if (p.key !== "day") {
        map.set(p.stemTenGod, (map.get(p.stemTenGod) ?? 0) + 1);
      }
      p.hidden.forEach((h) => {
        map.set(h.tenGod, (map.get(h.tenGod) ?? 0) + 1);
      });
    });
    return TEN_GODS.map((g) => ({ god: g, count: map.get(g) ?? 0 }));
  }, [chart]);

  return (
    <div>
      <div className="chart-top">
        <div className="chart-title">
          <span className="name">{chart.name || "未命名"}</span>
          <span className="badge">{chart.genderLabel}</span>
          <span className="badge blue">属{chart.zodiac}</span>
          <span className="badge">{chart.dayMasterElement}命</span>
        </div>
        <div className="chart-meta">
          <span className="kv">
            公历 <b>{fmtDateTime(solar.year, solar.month, solar.day, solar.hour, solar.minute)}</b>
          </span>
          <span className="kv">
            农历 <b>{chart.lunarText}</b>
          </span>
          {solar.trueSolarText && (
            <span className="kv">
              真太阳时 <b>{solar.trueSolarText}</b>（{solar.offsetMinutes > 0 ? "+" : ""}
              {solar.offsetMinutes} 分）
            </span>
          )}
          <span className="kv">
            月令 <b>{chart.pillars[1]?.branch}月</b>
          </span>
          <span className="kv">
            节气 <b>{chart.prevTerm.name} · {chart.nextTerm.name}</b>
          </span>
        </div>
        <div className="bazi-line">{chart.baZi}</div>
      </div>

      <div className="rel-block">
        <div className="rel-head">
          <span className="ln-title" style={{ marginBottom: 0 }}>
            地支关系（原局四支）
          </span>
          <span className="muted">
            合：六合 / 三合 / 三会 · 冲 · 刑：子卯、寅巳申、丑戌未、自刑 · 害 · 破
          </span>
        </div>
        <div className="chip-list" style={{ marginTop: 8 }}>
          {(chart.branchRelations ?? []).length === 0 && (
            <span className="muted">四支之间无刑冲合害</span>
          )}
          {(chart.branchRelations ?? []).map((r) => (
            <span
              className={`rel-chip tone-${relTone(r.kind)}`}
              key={`${r.kind}-${r.note}-${r.members.join("")}`}
            >
              <b>{r.kind}</b>
              {r.note}
              <em>（{r.members.join("·")}）</em>
            </span>
          ))}
        </div>
      </div>

      <div className="chart-scroll">
        <div className="pillar-grid">
          <div className="cell corner" />
          {chart.pillars.map((p, i) => (
            <div className={`cell phead ph-${i}`} key={`h-${p.key}`}>
              {p.label}
            </div>
          ))}

          <div className="cell rowlabel">主星</div>
          {chart.pillars.map((p) => (
            <div className="cell godline" key={`g-${p.key}`}>
              {p.stemTenGod}
            </div>
          ))}

          <div className="cell rowlabel">天干</div>
          {chart.pillars.map((p) => (
            <div className="cell stem-cell" key={`s-${p.key}`}>
              <span className={`ganzhi ${charClass(p.stem)}`}>{p.stem}</span>
              <span className="gz-elem">{p.stemElement} · {p.stemTenGod}</span>
            </div>
          ))}

          <div className="cell rowlabel">地支</div>
          {chart.pillars.map((p) => (
            <div className="cell branch-cell" key={`b-${p.key}`}>
              <span className={`ganzhi ${charClass(p.branch)}`}>{p.branch}</span>
              <span className="gz-elem">{p.branchElement} · 本气{p.hidden[0]?.tenGod ?? ""}</span>
            </div>
          ))}

          <div className="cell rowlabel">藏干</div>
          {chart.pillars.map((p) => (
            <div className="cell hidden-cell" key={`h2-${p.key}`}>
              {p.hidden.map((h) => (
                <div className="hidden-line" key={`${p.key}-${h.stem}`}>
                  <span className={`hs ${charClass(h.stem)}`}>{h.stem}</span>
                  <span className="hg">{h.element}</span>
                  <span className="hg">{h.kind}</span>
                </div>
              ))}
            </div>
          ))}

          <div className="cell rowlabel">副星·十神</div>
          {chart.pillars.map((p) => (
            <div className="cell hidden-cell" key={`h3-${p.key}`}>
              {p.hidden.map((h) => (
                <div className="hidden-line" key={`${p.key}-g-${h.stem}`}>
                  <span className="godline">{h.tenGod}</span>
                </div>
              ))}
            </div>
          ))}

          <div className="cell rowlabel">星运</div>
          {chart.pillars.map((p) => (
            <div className="cell" key={`x-${p.key}`}>
              {p.xingYun}
            </div>
          ))}

          <div className="cell rowlabel">自坐</div>
          {chart.pillars.map((p) => (
            <div className="cell" key={`z-${p.key}`}>
              {p.ziZuo}
            </div>
          ))}

          <div className="cell rowlabel">空亡</div>
          {chart.pillars.map((p) => (
            <div className="cell" key={`k-${p.key}`}>
              {p.kongWang ? <span className="kong">空</span> : <span className="dash">—</span>}
            </div>
          ))}

          <div className="cell rowlabel">纳音</div>
          {chart.pillars.map((p) => (
            <div className="cell" key={`n-${p.key}`}>
              {p.naYin}
            </div>
          ))}

          <div className="cell rowlabel" style={{ borderBottom: "none" }}>
            神煞
          </div>
          {chart.pillars.map((p) => (
            <div className="cell ss-cell" key={`ss-${p.key}`} style={{ borderBottom: "none" }}>
              {p.shenSha.length === 0 && <span className="ss-empty">—</span>}
              {p.shenSha.map((s) => (
                <span className="ss-item" key={`${p.key}-${s}`}>
                  {s}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="luck-block">
        <div className="luck-head">
          <span className="section-title">大运</span>
          <span className="muted">
            {chart.luck.forward ? "顺排" : "逆排"} · {chart.luck.startDesc} · 起运{" "}
            {chart.luck.startTime}
          </span>
        </div>
        <div className="luck-strip">
          {chart.luck.daYun.map((d) => (
            <button
              key={d.index}
              className={`dy-card ${d.index === selectedDy ? "active" : ""} ${d.current ? "current" : ""}`}
              onClick={() => onSelectDy(d.index)}
            >
              <div className="dy-gz">
                <span className={charClass(d.ganZhi[0])}>{d.ganZhi[0]}</span>
                <span className={charClass(d.ganZhi[1])}>{d.ganZhi[1]}</span>
              </div>
              <div className="dy-god">
                {d.tenGod}·{d.branchTenGod}
              </div>
              <div className="dy-age">
                {d.startAge}–{d.endAge} 岁
              </div>
              <div className="dy-year">
                {d.startYear}–{d.endYear}
              </div>
            </button>
          ))}
        </div>

        <div className="ln-wrap">
          <div className="ln-title">
            {dy.startYear}–{dy.endYear} 年流年（{dy.ganZhi} 运 · {dy.tenGod}）
            <span className="muted" style={{ marginLeft: 10 }}>
              点选某一年，看该年十二流月
            </span>
          </div>
          <div className="ln-chips">
            {dy.years.map((y) => (
              <button
                type="button"
                className={`ln-chip ${y.current ? "current" : ""} ${y.year === curYear?.year ? "active" : ""}`}
                key={y.year}
                onClick={() => setSelYear(y.year)}
              >
                <b>{y.year}</b>
                <span className="gz">
                  <span className={charClass(y.ganZhi[0])}>{y.ganZhi[0]}</span>
                  <span className={charClass(y.ganZhi[1])}>{y.ganZhi[1]}</span>
                </span>
                <i>
                  {y.age} 岁 · {y.tenGod}/{y.branchTenGod}
                </i>
              </button>
            ))}
          </div>
        </div>

        {curYear && (
          <div className="ly-wrap">
            <div className="ln-title">
              流年 / 流月（点选流年看当年运势，点选流月看当月十神）
              <span className="muted" style={{ marginLeft: 10 }}>
                月建以节气为界 · 十神以日主 {chart.dayMaster} 论
              </span>
            </div>

            <div className="flow-head">
              <div className="flow-card">
                <span className="flow-tag">流年</span>
                <span className="flow-year">{curYear.year}</span>
                <span className="flow-gz">
                  <span className={charClass(curYear.ganZhi[0])}>{curYear.ganZhi[0]}</span>
                  <span className={charClass(curYear.ganZhi[1])}>{curYear.ganZhi[1]}</span>
                </span>
                <span className="flow-god">干 · {curYear.tenGod}</span>
                <span className="flow-god alt">支 · {curYear.branchTenGod}</span>
                <span className="flow-hidden">
                  藏干
                  {(curYear.hidden ?? []).map((h) => (
                    <em key={`yh-${h.stem}`}>
                      {h.stem}
                      <b>{h.tenGod}</b>
                    </em>
                  ))}
                </span>
                <span className="flow-rel">
                  {(curYear.relations ?? []).length === 0 && <i>与命局无刑冲合害</i>}
                  {(curYear.relations ?? []).map((r) => (
                    <i className={`tone-${relTone(r.kind)}`} key={`yr-${r.note}-${r.members.join("")}`}>
                      {r.note}（{r.members.join("·")}）
                    </i>
                  ))}
                </span>
                <span className="flow-sub">
                  {curYear.age} 虚岁 · 行 {dy.ganZhi} 运（干{dy.tenGod} / 支{dy.branchTenGod}）
                </span>
              </div>
              <div className="flow-card main">
                <span className="flow-tag">流月</span>
                <span className="flow-year">
                  {curMonth?.label}
                  <em>{curMonth?.term}</em>
                </span>
                <span className="flow-gz">
                  <span className={charClass(curMonth?.ganZhi[0] ?? "")}>{curMonth?.ganZhi[0]}</span>
                  <span className={charClass(curMonth?.ganZhi[1] ?? "")}>{curMonth?.ganZhi[1]}</span>
                </span>
                <span className="flow-god">干 · {curMonth?.tenGod}</span>
                <span className="flow-god alt">支 · {curMonth?.branchTenGod}</span>
                <span className="flow-hidden">
                  藏干
                  {(curMonth?.hidden ?? []).map((h) => (
                    <em key={`mh-${h.stem}`}>
                      {h.stem}
                      <b>{h.tenGod}</b>
                    </em>
                  ))}
                </span>
                <span className="flow-rel">
                  {(curMonth?.relations ?? []).length === 0 && <i>与命局无刑冲合害</i>}
                  {(curMonth?.relations ?? []).map((r) => (
                    <i className={`tone-${relTone(r.kind)}`} key={`mr-${r.note}-${r.members.join("")}`}>
                      {r.note}（{r.members.join("·")}）
                    </i>
                  ))}
                </span>
                <span className="flow-sub">
                  {curYear.ganZhi} 年 · {curMonth?.term} 起月建
                </span>
              </div>
            </div>

            <div className="ly-grid">
              {months.map((m) => (
                <button
                  type="button"
                  className={`ly-chip ${m.index === (curMonth?.index ?? 0) ? "active" : ""}`}
                  key={m.index}
                  onClick={() => setSelMonth(m.index)}
                >
                  <span className="ly-name">
                    {m.label}
                    <em>{m.term}</em>
                  </span>
                  <span className="gz">
                    <span className={charClass(m.ganZhi[0])}>{m.ganZhi[0]}</span>
                    <span className={charClass(m.ganZhi[1])}>{m.ganZhi[1]}</span>
                  </span>
                  <i>
                    {m.tenGod}·{m.branchTenGod}
                  </i>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="sub-block">
          <div className="ln-title">十神统计（四柱天干 + 全部藏干）</div>
          <div className="tg-grid">
            {tenGodStats.map((t) => (
              <div className={`tg-cell ${t.count === 0 ? "zero" : ""}`} key={t.god}>
                <b>{t.god}</b>
                <i>{t.count}</i>
              </div>
            ))}
          </div>
        </div>

        <div className="sub-block">
          <div className="ln-title">神煞总览（{chart.shenShaSummary.length} 项）</div>
          <div className="chip-list">
            {chart.shenShaSummary.length === 0 && <span className="muted">无</span>}
            {chart.shenShaSummary.map((s) => (
              <span className="chip" key={`sum-${s}`}>
                {s}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
