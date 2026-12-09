export const ELEMENT_CLASS: Record<string, string> = {
  木: "el-wood",
  火: "el-fire",
  土: "el-earth",
  金: "el-metal",
  水: "el-water",
};

const CHAR_ELEMENT: Record<string, string> = {};
for (const c of "甲乙") CHAR_ELEMENT[c] = "木";
for (const c of "丙丁") CHAR_ELEMENT[c] = "火";
for (const c of "戊己") CHAR_ELEMENT[c] = "土";
for (const c of "庚辛") CHAR_ELEMENT[c] = "金";
for (const c of "壬癸") CHAR_ELEMENT[c] = "水";
for (const c of "寅卯") CHAR_ELEMENT[c] = "木";
for (const c of "巳午") CHAR_ELEMENT[c] = "火";
for (const c of "辰戌丑未") CHAR_ELEMENT[c] = "土";
for (const c of "申酉") CHAR_ELEMENT[c] = "金";
for (const c of "亥子") CHAR_ELEMENT[c] = "水";

export function charClass(ch: string): string {
  return ELEMENT_CLASS[CHAR_ELEMENT[ch]] ?? "";
}

export function elementClass(el: string): string {
  return ELEMENT_CLASS[el] ?? "";
}

export function bgClass(el: string): string {
  const map: Record<string, string> = { 木: "bg-wood", 火: "bg-fire", 土: "bg-earth", 金: "bg-metal", 水: "bg-water" };
  return map[el] ?? "";
}

export function pad(n: number): string {
  return n.toString().padStart(2, "0");
}

export function fmtDateTime(y: number, m: number, d: number, h: number, mi: number): string {
  return `${y}-${pad(m)}-${pad(d)} ${pad(h)}:${pad(mi)}`;
}

export function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

export function fmtTime(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 从丙子一类的干支串里取出天干、地支 */
export function splitGz(gz: string): [string, string] {
  return [gz.slice(0, 1), gz.slice(1, 2)];
}
