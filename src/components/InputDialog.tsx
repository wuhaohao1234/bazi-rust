import { useEffect, useRef, useState } from "react";
import type { ChartInput, Profile } from "../engine/types";

const CITIES: { name: string; lon: number; lat: number }[] = [
  { name: "北京市", lon: 116.4074, lat: 39.9042 },
  { name: "上海市", lon: 121.4737, lat: 31.2304 },
  { name: "广州市", lon: 113.2644, lat: 23.1291 },
  { name: "深圳市", lon: 114.0579, lat: 22.5431 },
  { name: "成都市", lon: 104.0665, lat: 30.5728 },
  { name: "西安市", lon: 108.9398, lat: 34.3416 },
  { name: "徐州市", lon: 117.1848, lat: 34.2618 },
  { name: "乌鲁木齐市", lon: 87.6168, lat: 43.8256 },
  { name: "哈尔滨市", lon: 126.5349, lat: 45.8038 },
  { name: "香港", lon: 114.1694, lat: 22.3193 },
  { name: "台北市", lon: 121.5654, lat: 25.033 },
];

export const DEFAULT_INPUT: ChartInput = {
  name: "",
  gender: "男",
  calendar: "solar",
  year: 1990,
  month: 1,
  day: 1,
  hour: 0,
  minute: 0,
  isLeapMonth: false,
  place: "北京市",
  longitude: 116.4074,
  latitude: 39.9042,
  timezone: 8,
  useTrueSolar: false,
  ziRule: "nextDay",
  currentYear: new Date().getFullYear(),
};

interface Props {
  open: boolean;
  initial: Profile | null;
  onClose: () => void;
  onSubmit: (input: ChartInput) => void;
}

export function InputDialog({ open, initial, onClose, onSubmit }: Props) {
  const [form, setForm] = useState<ChartInput>(DEFAULT_INPUT);
  const [err, setErr] = useState<string | null>(null);
  const [cityOpen, setCityOpen] = useState(false);
  const [cityTyping, setCityTyping] = useState(false);
  const cityRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setErr(null);
    setCityOpen(false);
    setForm(initial ? { ...initial.input } : { ...DEFAULT_INPUT, currentYear: new Date().getFullYear() });
  }, [open, initial]);

  // 点组件外部收起城市列表
  useEffect(() => {
    if (!cityOpen) return;
    const onDocDown = (e: MouseEvent) => {
      if (cityRef.current && !cityRef.current.contains(e.target as Node)) setCityOpen(false);
    };
    document.addEventListener("mousedown", onDocDown);
    return () => document.removeEventListener("mousedown", onDocDown);
  }, [cityOpen]);

  // 展开城市列表时把该字段滚入可视区，避免被弹窗底边裁住
  useEffect(() => {
    if (!cityOpen) return;
    cityRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [cityOpen]);

  if (!open) return null;

  const cityQuery = form.place.trim();
  // 聚焦时列出全部城市；只有用户真的在改字时才按关键词过滤
  const cityList = cityTyping && cityQuery ? CITIES.filter((c) => c.name.includes(cityQuery)) : CITIES;

  const set = <K extends keyof ChartInput>(k: K, v: ChartInput[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  function applyCity(name: string) {
    const c = CITIES.find((x) => x.name === name);
    if (!c) {
      set("place", name);
      return;
    }
    setForm((f) => ({ ...f, place: c.name, longitude: c.lon, latitude: c.lat }));
  }

  function submit() {
    if (form.year < 1900 || form.year > 2100) return setErr("年份请填 1900–2100");
    if (form.month < 1 || form.month > 12) return setErr("月份不合法");
    if (form.day < 1 || form.day > 31) return setErr("日期不合法");
    if (form.hour < 0 || form.hour > 23) return setErr("小时请填 0–23");
    if (form.minute < 0 || form.minute > 59) return setErr("分钟请填 0–59");
    if (form.longitude < -180 || form.longitude > 180) return setErr("经度请填 -180–180");
    setErr(null);
    onSubmit({ ...form, name: form.name.trim(), currentYear: new Date().getFullYear() });
  }

  return (
    <div className="modal-mask" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div className="section-title">{initial ? "编辑命造" : "新建排盘"}</div>
          <div className="spacer" />
          <button className="btn ghost sm" onClick={onClose}>
            关闭
          </button>
        </div>

        <div className="modal-body">
          <div className="form-grid">
            <div className="field">
              <label>姓名 / 称呼</label>
              <input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="某某" />
            </div>

            <div className="field">
              <label>性别</label>
              <div className="seg">
                <button className={form.gender === "男" ? "on" : ""} onClick={() => set("gender", "男")}>
                  男（乾造）
                </button>
                <button className={form.gender === "女" ? "on" : ""} onClick={() => set("gender", "女")}>
                  女（坤造）
                </button>
              </div>
            </div>

            <div className="field">
              <label>历法</label>
              <div className="seg">
                <button className={form.calendar === "solar" ? "on" : ""} onClick={() => set("calendar", "solar")}>
                  公历
                </button>
                <button className={form.calendar === "lunar" ? "on" : ""} onClick={() => set("calendar", "lunar")}>
                  农历
                </button>
              </div>
            </div>

            <div className="field">
              <label>出生日期</label>
              <div className="date-row">
                <input
                  type="number"
                  value={form.year}
                  onChange={(e) => set("year", Number(e.target.value))}
                />
                <input
                  type="number"
                  value={form.month}
                  min={1}
                  max={12}
                  onChange={(e) => set("month", Number(e.target.value))}
                />
                <input
                  type="number"
                  value={form.day}
                  min={1}
                  max={31}
                  onChange={(e) => set("day", Number(e.target.value))}
                />
              </div>
            </div>

            <div className="field">
              <label>出生时刻（24 小时制）</label>
              <div className="time-row">
                <input
                  type="number"
                  value={form.hour}
                  min={0}
                  max={23}
                  onChange={(e) => set("hour", Number(e.target.value))}
                />
                <input
                  type="number"
                  value={form.minute}
                  min={0}
                  max={59}
                  onChange={(e) => set("minute", Number(e.target.value))}
                />
              </div>
            </div>

            {form.calendar === "lunar" && (
              <div className="field">
                <label>闰月</label>
                <label className="check-line">
                  <input
                    type="checkbox"
                    checked={form.isLeapMonth}
                    onChange={(e) => set("isLeapMonth", e.target.checked)}
                  />
                  本月为闰月
                </label>
              </div>
            )}

            <div className="field" ref={cityRef}>
              <label>出生地（下拉选择，或直接手输地名）</label>
              <div className="combo">
                <input
                  value={form.place}
                  onFocus={() => {
                    setCityOpen(true);
                    setCityTyping(false);
                  }}
                  onClick={() => {
                    setCityOpen(true);
                    setCityTyping(false);
                  }}
                  onChange={(e) => {
                    set("place", e.target.value);
                    setCityOpen(true);
                    setCityTyping(true);
                  }}
                  placeholder="例如 徐州市"
                />
                <button type="button" className="combo-toggle" onClick={() => setCityOpen((o) => !o)}>
                  {cityOpen ? "▴" : "▾"}
                </button>
              </div>
              {cityOpen && (
                <div className="combo-panel">
                  {cityList.length === 0 && (
                    <div className="combo-empty">
                      没有匹配的内置城市，可直接用上面输入的地名，并手动填经纬度。
                    </div>
                  )}
                  {cityList.map((c) => (
                    <button
                      type="button"
                      key={c.name}
                      className={`combo-item ${form.place === c.name ? "on" : ""}`}
                      onClick={() => {
                        applyCity(c.name);
                        setCityOpen(false);
                        setCityTyping(false);
                      }}
                    >
                      <span>{c.name}</span>
                      <span className="coord">
                        {c.lon.toFixed(2)}E · {c.lat.toFixed(2)}N
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="field">
              <label>经度 / 纬度（真太阳时用）</label>
              <div className="time-row">
                <input
                  type="number"
                  step="0.0001"
                  value={form.longitude}
                  onChange={(e) => set("longitude", Number(e.target.value))}
                />
                <input
                  type="number"
                  step="0.0001"
                  value={form.latitude}
                  onChange={(e) => set("latitude", Number(e.target.value))}
                />
              </div>
            </div>

            <div className="field">
              <label>时区（东八区填 8）</label>
              <input
                type="number"
                step="0.5"
                value={form.timezone}
                onChange={(e) => set("timezone", Number(e.target.value))}
              />
            </div>

            <div className="field">
              <label>真太阳时</label>
              <label className="check-line">
                <input
                  type="checkbox"
                  checked={form.useTrueSolar}
                  onChange={(e) => set("useTrueSolar", e.target.checked)}
                />
                按出生地经度 + 均时差修正
              </label>
            </div>

            <div className="field full">
              <label>子时规则</label>
              <div className="seg">
                <button
                  className={form.ziRule === "nextDay" ? "on" : ""}
                  onClick={() => set("ziRule", "nextDay")}
                >
                  子时换日（23:00 起算次日）
                </button>
                <button
                  className={form.ziRule === "sameDay" ? "on" : ""}
                  onClick={() => set("ziRule", "sameDay")}
                >
                  晚子时不换日（日柱算当天）
                </button>
              </div>
            </div>
          </div>

          {err && (
            <div className="error-box" style={{ marginTop: 16 }}>
              {err}
            </div>
          )}
        </div>

        <div className="modal-foot">
          <button className="btn" onClick={onClose}>
            取消
          </button>
          <button className="btn primary" onClick={submit}>
            开始排盘
          </button>
        </div>
      </div>
    </div>
  );
}
