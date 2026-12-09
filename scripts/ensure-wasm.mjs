// 若 WASM 产物不存在则自动构建；已存在则跳过，保证 `npm run dev` 一条命令可跑。
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const artifact = resolve(root, "public/wasm/bazi_core.wasm");

if (existsSync(artifact)) {
  console.log("[wasm] 已存在，跳过构建");
  process.exit(0);
}

console.log("[wasm] 未找到产物，开始编译 bazi-core → wasm …");
try {
  execSync("bash scripts/build-wasm.sh", { stdio: "inherit", cwd: root });
} catch {
  console.error("[wasm] 构建失败：网页模式不可用；桌面端（Tauri 原生排盘）不受影响。");
  console.error("       可在装好 rustup wasm32 目标后再执行：npm run wasm");
  process.exit(0);
}
