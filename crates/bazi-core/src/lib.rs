//! 八字排盘核心引擎。
//!
//! 设计目标：
//! - 同一份 Rust 代码既跑在 Tauri 桌面端（原生），也编译成 WASM 跑在浏览器里，
//!   保证「网页调试版」与「桌面版」排出来的八字逐字一致。
//! - 对外只暴露两个入口：`compute_chart_json`（原生 & WASM 共用）。

pub mod chart;
pub mod model;
pub mod relations;
pub mod shensha;
pub mod tables;
pub mod time;

#[cfg(target_arch = "wasm32")]
pub mod wasm_abi;

/// 统一入口：输入 JSON，输出 JSON。
/// 成功：`{"ok": true, "data": ChartData}`
/// 失败：`{"ok": false, "error": "..."}`
pub fn compute_chart_json(input_json: &str) -> String {
    use serde_json::json;

    let input: model::ChartInput = match serde_json::from_str(input_json) {
        Ok(v) => v,
        Err(e) => return json!({"ok": false, "error": format!("参数解析失败：{e}")}).to_string(),
    };

    match chart::build_chart(&input) {
        Ok(data) => json!({"ok": true, "data": data}).to_string(),
        Err(e) => json!({"ok": false, "error": e}).to_string(),
    }
}
