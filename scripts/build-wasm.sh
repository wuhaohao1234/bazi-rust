#!/usr/bin/env bash
# 编译浏览器版引擎：原生 cargo 构建，不依赖 wasm-pack / wasm-bindgen。
set -euo pipefail
cd "$(dirname "$0")/.."

echo "[wasm] cargo build → wasm32-unknown-unknown (release)"
cargo build -p bazi-core --target wasm32-unknown-unknown --release

mkdir -p public/wasm
cp target/wasm32-unknown-unknown/release/bazi_core.wasm public/wasm/bazi_core.wasm

echo "[wasm] 产物：$(ls -lh public/wasm/bazi_core.wasm | awk '{print $5}')"
