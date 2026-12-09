// 浏览器侧 WASM 加载器：直接实例化裸 wasm，不依赖 wasm-bindgen 生成的 JS 胶水。

interface WasmExports {
  memory: WebAssembly.Memory;
  bazi_alloc: (len: number) => number;
  bazi_compute: (ptr: number, len: number) => bigint;
  bazi_free: (ptr: number, len: number) => void;
}

let instancePromise: Promise<WasmExports> | null = null;

async function load(): Promise<WasmExports> {
  if (!instancePromise) {
    instancePromise = (async () => {
      const url = `${import.meta.env.BASE_URL}wasm/bazi_core.wasm`;
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`加载 WASM 失败：${resp.status} ${url}`);
      const bytes = await resp.arrayBuffer();
      const { instance } = await WebAssembly.instantiate(bytes, {});
      return instance.exports as unknown as WasmExports;
    })();
  }
  return instancePromise;
}

const enc = new TextEncoder();
const dec = new TextDecoder();

/** 与原生端 `bazi_core::compute_chart_json` 完全同一个实现。 */
export async function computeChartJson(input: string): Promise<string> {
  const ex = await load();
  const data = enc.encode(input);

  const inPtr = ex.bazi_alloc(data.length);
  new Uint8Array(ex.memory.buffer, inPtr, data.length).set(data);

  const packed = ex.bazi_compute(inPtr, data.length);
  ex.bazi_free(inPtr, data.length);

  const outLen = Number(packed & 0xffffffffn);
  const outPtr = Number(packed >> 32n);
  const bytes = new Uint8Array(ex.memory.buffer, outPtr, outLen);
  const text = dec.decode(bytes);
  ex.bazi_free(outPtr, outLen);
  return text;
}

export async function wasmReady(): Promise<boolean> {
  try {
    await load();
    return true;
  } catch {
    return false;
  }
}
