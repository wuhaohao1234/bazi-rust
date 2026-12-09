import type { ChartData } from "../engine/types";
import { fmtDateTime } from "../lib/format";

export function BasicTab({ chart }: { chart: ChartData }) {
  const s = chart.solar;
  const monthPillar = chart.pillars[1];
  const rows: [string, React.ReactNode][] = [
    ["姓名", chart.name || "未命名"],
    ["性别", `${chart.gender}（${chart.genderLabel}）`],
    ["公历", fmtDateTime(s.year, s.month, s.day, s.hour, s.minute)],
    ["农历", chart.lunarText],
    ["四柱", chart.baZi],
    ["生肖", `属${chart.zodiac}`],
    ["日主", `${chart.dayMaster}（${chart.dayMasterElement}）`],
    [
      "月令",
      `${monthPillar.branch}月 · ${monthPillar.stem}${monthPillar.branch}（${monthPillar.naYin}）`,
    ],
    ["藏干", monthPillar.hidden.map((h) => `${h.stem}${h.element}${h.kind}·${h.tenGod}`).join(" / ")],
    ["胎元", chart.fetalOrigin],
    ["命宫", chart.ownSign],
    ["身宫", chart.bodySign],
    ["上一节气", `${chart.prevTerm.name} · ${chart.prevTerm.time}`],
    ["下一节气", `${chart.nextTerm.name} · ${chart.nextTerm.time}`],
    ["真太阳时", s.trueSolarText ? `${s.trueSolarText}（偏移 ${s.offsetMinutes} 分钟）` : "未启用"],
    ["起运", `${chart.luck.startDesc}（${chart.luck.startTime}）`],
    ["排运方向", chart.luck.forward ? "阳男阴女 / 顺排" : "阴男阳女 / 逆排"],
  ];

  return (
    <div className="card card-pad">
      <div className="section-title" style={{ marginBottom: 14 }}>
        基本信息
      </div>
      <div className="info-grid">
        {rows.map(([k, v]) => (
          <div className="info-row" key={k}>
            <div className="k">{k}</div>
            <div className="v">{v}</div>
          </div>
        ))}
      </div>
      <div className="muted" style={{ marginTop: 16, lineHeight: 1.9 }}>
        月柱以节气为界，年柱以立春为界；晚子时按「子时换日」处理（可在排盘设置中改为不换日）。
        真太阳时按出生地经度 + 均时差修正，均时差为近似公式，误差约 ±30 秒。
      </div>
    </div>
  );
}
