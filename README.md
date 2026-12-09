# 玄枢八字 · Rust 版

Rust + React 的八字排盘工具，一套代码同时输出：

- **macOS 桌面端**：Tauri v2 包装，原生 Rust 引擎计算，数据存本地 SQLite；
- **网页调试版**：同一份 Rust 引擎编译成 WASM，浏览器里直接跑，方便对着 DevTools 调 UI。

排盘算法与「问真八字」一类子平软件对齐（四柱、十神、藏干、副星、星运、自坐、空亡、纳音、神煞、大运、流年、小运），界面按问真那套宣纸 + 金线的视觉做。

---

## 1. 目录结构

```
bazi-rust/
├── crates/bazi-core/        # 排盘核心（原生 + WASM 共用，唯一算法源）
│   ├── src/chart.rs         # 排盘主流程
│   ├── src/tables.rs        # 干支/五行/藏干/十神/十二长生
│   ├── src/shensha.rs       # 神煞查表
│   ├── src/time.rs          # 真太阳时（经度 + 均时差）
│   ├── src/model.rs         # 输入/输出结构（serde camelCase）
│   ├── src/wasm_abi.rs      # 裸 WASM 导出（不依赖 wasm-bindgen）
│   └── tests/chart_tests.rs # 回归测试（含问真基准命例）
├── src/                     # React 前端
│   ├── engine/              # 统一排盘入口（Tauri invoke / WASM）
│   ├── storage/             # 缓存适配器（SQLite / IndexedDB）
│   ├── components/          # 命盘表、大运流年、细盘、笔记、缓存页
│   └── styles/theme.css     # 问真风格主题
├── src-tauri/               # Tauri 桌面壳 + 本地 SQLite 命令
├── public/wasm/             # 构建产物 bazi_core.wasm（不入库）
└── scripts/                 # wasm 构建 / 自动检测
```

## 2. 启动

```bash
# 首次
npm install

# 网页调试（默认 http://127.0.0.1:1420）
npm run dev

# 桌面端（自动先起 vite，再开 Tauri 窗口）
npm run desktop

# 核心引擎测试
npm run test:core

# 手动重建 WASM（改用 Rust 代码后需执行）
npm run wasm

# 打包 .app / .dmg
npm run desktop:build
```

> WASM 用 `cargo build --target wasm32-unknown-unknown` 直接产出，再用原生 `WebAssembly.instantiate` 加载，
> **不需要 wasm-pack / wasm-bindgen**，因此不往系统里装额外工具。

## 3. 算法口径

| 项目 | 口径 |
|---|---|
| 历法 | 公历 / 农历（含闰月），农历转公历走 tyme4rs |
| 年柱 | 以**立春**为界，非正月初一 |
| 月柱 | 以**节气**（十二节）为界 |
| 日柱 | 默认**子时换日**：23:00 起算次日；可切换「晚子时不换日」 |
| 时柱 | 两小时一柱，23:00–01:00 为子时 |
| 真太阳时 | 平太阳时 = 区时 + (经度 − 时区中央经线) × 4 分/度；再加均时差（近似公式，误差约 ±30 秒） |
| 起运 | 3 天 = 1 年、1 天 = 4 个月、1 时辰 = 10 天（与 tyme4rs 默认 provider 一致），顺逆按「阳男阴女顺、阴男阳女逆」 |
| 大运 | 从月柱起顺/逆排，10 年一运，附每年流年干支与十神 |
| 小运 | 从童限起逐岁推，供未起运阶段参考 |
| 旺衰 | **简化估算**：四干各 1 分，藏干本/中/余 1.0/0.45/0.25，月支 ×1.5；同党（比劫+印）占比 ≥55% 判身强、≤45% 判身弱 |

十神、十二长生、旬空、纳音均由表驱动计算，不依赖第三方「算命库」的结论。

## 4. 缓存设计（本项目的重点之一）

三层缓存，全部落在本机：

1. **排盘结果缓存**
   - 键：`bazi:{历法}|{年}|{月}|{日}|{时}|{分}|{闰月}|{性别}|{经度}|{时区}|{真太阳时}|{子时规则}`
   - 桌面端：`~/Library/Application Support/com.abu0418.bazi/bazi.db` 的 `chart_cache` 表（带命中计数）；
   - 网页端：IndexedDB 的 `bazi_chart_cache`；
   - 命中即跳过整个计算，界面右上角会显示「缓存命中 · x ms」。
2. **命主档案 + 断事笔记**
   - `profiles` 表存输入参数、笔记、最近一次命盘 JSON；
   - 侧边栏即命主库，点开秒开（直接读命盘 JSON）。
3. **设置/未来扩展**
   - 预留 `settings` 键值表，桌面端已封装 `settings_get / settings_set`。

清缓存只清排盘结果，不动档案与笔记。

## 5. 已知边界

- 真太阳时的均时差是近似式，跨分钟边界时可能与专业软件差 1 分钟；
- 神煞流派差异大，本项目收录常用 20 余种，且仅作参考；
- 旺衰是快速定位用的简化模型，不替代专业量化与调候取用；
- 目前未做：紫微斗数、合婚、择日、流月流日详细断法。

## 6. 技术栈

Rust 1.96 · tyme4rs 1.5 · serde · Tauri 2 · rusqlite（bundled）· React 19 · Vite 6 · TypeScript 5。
