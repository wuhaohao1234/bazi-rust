import { useEffect, useState } from "react";

interface Props {
  note: string;
  disabled: boolean;
  onSave: (text: string) => Promise<void>;
}

export function NotesTab({ note, disabled, onSave }: Props) {
  const [text, setText] = useState(note);
  const [saved, setSaved] = useState<"idle" | "saving" | "ok">("idle");

  useEffect(() => {
    setText(note);
    setSaved("idle");
  }, [note]);

  async function save() {
    if (disabled) return;
    setSaved("saving");
    await onSave(text);
    setSaved("ok");
    setTimeout(() => setSaved("idle"), 1800);
  }

  return (
    <div className="card card-pad">
      <div style={{ display: "flex", alignItems: "center", marginBottom: 12 }}>
        <div className="section-title">断事笔记</div>
        <div className="spacer" />
        <span className="muted" style={{ marginRight: 12 }}>
          {saved === "saving" ? "保存中…" : saved === "ok" ? "已保存" : "改动后点保存"}
        </span>
        <button className="btn sm" onClick={save} disabled={disabled}>
          保存笔记
        </button>
      </div>
      <textarea
        className="note-area"
        value={text}
        disabled={disabled}
        placeholder="记下断语、应期、验证与复盘。笔记跟随命主档案一起缓存，重启后仍在。"
        onChange={(e) => setText(e.target.value)}
        onBlur={save}
      />
      <div className="muted" style={{ marginTop: 10 }}>
        笔记保存在当前命主的本地档案中（桌面端 SQLite / 网页端 IndexedDB），不上传任何服务器。
      </div>
    </div>
  );
}
