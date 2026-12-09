//! 面向浏览器的裸 WASM ABI（不依赖 wasm-bindgen / wasm-pack）。
//!
//! 约定：
//! - `bazi_alloc(len)` 申请一块长度为 len 的字节缓冲区，返回指针；
//! - `bazi_compute(ptr, len) -> u64`：读取 UTF-8 JSON，返回 `(out_ptr << 32) | out_len`；
//! - `bazi_free(ptr, len)` 释放缓冲区。

use std::mem;

/// 申请输入缓冲区。
#[no_mangle]
pub extern "C" fn bazi_alloc(len: usize) -> *mut u8 {
    let mut v: Vec<u8> = Vec::with_capacity(len);
    let ptr = v.as_mut_ptr();
    mem::forget(v);
    ptr
}

/// 释放缓冲区。
#[no_mangle]
pub extern "C" fn bazi_free(ptr: *mut u8, len: usize) {
    if ptr.is_null() || len == 0 {
        return;
    }
    unsafe {
        let v: Vec<u8> = Vec::from_raw_parts(ptr, len, len);
        drop(v);
    }
}

/// 排盘：输入 JSON 指针 + 长度，输出打包后的 (ptr, len)。
#[no_mangle]
pub extern "C" fn bazi_compute(ptr: *const u8, len: usize) -> u64 {
    let input = if ptr.is_null() || len == 0 {
        String::new()
    } else {
        let slice = unsafe { std::slice::from_raw_parts(ptr, len) };
        String::from_utf8_lossy(slice).to_string()
    };

    let text = crate::compute_chart_json(&input);

    let mut out: Vec<u8> = Vec::with_capacity(text.len());
    out.extend_from_slice(text.as_bytes());
    let out_len = out.len();
    let out_ptr = out.as_mut_ptr();
    mem::forget(out);

    ((out_ptr as u64) << 32) | (out_len as u64)
}
