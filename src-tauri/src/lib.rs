//! 桌面端：本地 SQLite 缓存 + 原生排盘命令。
//!
//! 数据全部留在本机 `~/Library/Application Support/com.abu0418.bazi/bazi.db`，
//! 不联网、不上传。

use std::sync::Mutex;

use rusqlite::{params, Connection};
use serde_json::Value;
use tauri::Manager;

pub struct Db(pub Mutex<Connection>);

impl Db {
    pub fn open(path: &std::path::Path) -> Result<Self, String> {
        let conn = Connection::open(path).map_err(|e| format!("打开数据库失败：{e}"))?;
        conn.execute_batch(
            r#"
            PRAGMA journal_mode = WAL;
            CREATE TABLE IF NOT EXISTS profiles (
                id          TEXT PRIMARY KEY,
                payload     TEXT NOT NULL,
                updated_at  INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS chart_cache (
                key         TEXT PRIMARY KEY,
                payload     TEXT NOT NULL,
                created_at  INTEGER NOT NULL,
                hit         INTEGER NOT NULL DEFAULT 0
            );
            CREATE TABLE IF NOT EXISTS settings (
                key         TEXT PRIMARY KEY,
                value       TEXT NOT NULL
            );
            "#,
        )
        .map_err(|e| format!("初始化表结构失败：{e}"))?;
        Ok(Self(Mutex::new(conn)))
    }
}

fn now_ms() -> i64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

#[tauri::command]
fn compute_chart(input_json: String) -> String {
    bazi_core::compute_chart_json(&input_json)
}

#[tauri::command]
fn list_profiles(state: tauri::State<'_, Db>) -> Result<Vec<Value>, String> {
    let conn = state.0.lock().map_err(|_| "数据库锁异常".to_string())?;
    let mut stmt = conn
        .prepare("SELECT payload FROM profiles ORDER BY updated_at DESC")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], |row| row.get::<_, String>(0))
        .map_err(|e| e.to_string())?;
    let mut out = Vec::new();
    for r in rows {
        let s = r.map_err(|e| e.to_string())?;
        if let Ok(v) = serde_json::from_str::<Value>(&s) {
            out.push(v);
        }
    }
    Ok(out)
}

#[tauri::command]
fn upsert_profile(state: tauri::State<'_, Db>, profile: String) -> Result<(), String> {
    let v: Value = serde_json::from_str(&profile).map_err(|e| e.to_string())?;
    let id = v
        .get("id")
        .and_then(|x| x.as_str())
        .ok_or_else(|| "profile 缺少 id".to_string())?
        .to_string();
    let conn = state.0.lock().map_err(|_| "数据库锁异常".to_string())?;
    conn.execute(
        "INSERT INTO profiles (id, payload, updated_at) VALUES (?1, ?2, ?3)
         ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at",
        params![id, profile, now_ms()],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn delete_profile(state: tauri::State<'_, Db>, id: String) -> Result<(), String> {
    let conn = state.0.lock().map_err(|_| "数据库锁异常".to_string())?;
    conn.execute("DELETE FROM profiles WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn cache_get(state: tauri::State<'_, Db>, key: String) -> Result<Option<String>, String> {
    let conn = state.0.lock().map_err(|_| "数据库锁异常".to_string())?;
    let mut stmt = conn
        .prepare("SELECT payload FROM chart_cache WHERE key = ?1")
        .map_err(|e| e.to_string())?;
    let mut rows = stmt.query(params![key]).map_err(|e| e.to_string())?;
    if let Some(row) = rows.next().map_err(|e| e.to_string())? {
        let payload: String = row.get(0).map_err(|e| e.to_string())?;
        conn.execute("UPDATE chart_cache SET hit = hit + 1 WHERE key = ?1", params![key])
            .map_err(|e| e.to_string())?;
        Ok(Some(payload))
    } else {
        Ok(None)
    }
}

#[tauri::command]
fn cache_put(state: tauri::State<'_, Db>, key: String, payload: String) -> Result<(), String> {
    let conn = state.0.lock().map_err(|_| "数据库锁异常".to_string())?;
    conn.execute(
        "INSERT INTO chart_cache (key, payload, created_at, hit) VALUES (?1, ?2, ?3, 0)
         ON CONFLICT(key) DO UPDATE SET payload = excluded.payload, created_at = excluded.created_at",
        params![key, payload, now_ms()],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn cache_stats(state: tauri::State<'_, Db>) -> Result<Value, String> {
    let conn = state.0.lock().map_err(|_| "数据库锁异常".to_string())?;
    let count: i64 = conn
        .query_row("SELECT COUNT(*) FROM chart_cache", [], |r| r.get(0))
        .unwrap_or(0);
    let hits: i64 = conn
        .query_row("SELECT COALESCE(SUM(hit), 0) FROM chart_cache", [], |r| r.get(0))
        .unwrap_or(0);
    let bytes: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(LENGTH(payload)), 0) FROM chart_cache",
            [],
            |r| r.get(0),
        )
        .unwrap_or(0);
    Ok(serde_json::json!({ "entries": count, "hits": hits, "bytes": bytes }))
}

#[tauri::command]
fn cache_clear(state: tauri::State<'_, Db>) -> Result<(), String> {
    let conn = state.0.lock().map_err(|_| "数据库锁异常".to_string())?;
    conn.execute("DELETE FROM chart_cache", [])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn settings_get(state: tauri::State<'_, Db>, key: String) -> Result<Option<String>, String> {
    let conn = state.0.lock().map_err(|_| "数据库锁异常".to_string())?;
    let mut stmt = conn
        .prepare("SELECT value FROM settings WHERE key = ?1")
        .map_err(|e| e.to_string())?;
    let mut rows = stmt.query(params![key]).map_err(|e| e.to_string())?;
    if let Some(row) = rows.next().map_err(|e| e.to_string())? {
        Ok(Some(row.get(0).map_err(|e| e.to_string())?))
    } else {
        Ok(None)
    }
}

#[tauri::command]
fn settings_set(state: tauri::State<'_, Db>, key: String, value: String) -> Result<(), String> {
    let conn = state.0.lock().map_err(|_| "数据库锁异常".to_string())?;
    conn.execute(
        "INSERT INTO settings (key, value) VALUES (?1, ?2)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        params![key, value],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let dir = app
                .path()
                .app_data_dir()
                .map_err(|e| format!("无法定位数据目录：{e}"))?;
            std::fs::create_dir_all(&dir)?;
            let db = Db::open(&dir.join("bazi.db"))?;
            app.manage(db);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            compute_chart,
            list_profiles,
            upsert_profile,
            delete_profile,
            cache_get,
            cache_put,
            cache_stats,
            cache_clear,
            settings_get,
            settings_set
        ])
        .run(tauri::generate_context!())
        .expect("Tauri 启动失败");
}
