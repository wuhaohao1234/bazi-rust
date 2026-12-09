/** 运行环境识别：Tauri 桌面端 or 浏览器。独立成文件避免 engine/storage 互相 import。 */
export function isDesktop(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}
