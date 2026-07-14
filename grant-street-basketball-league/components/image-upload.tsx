"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";

/**
 * Uploads an image to a public Supabase Storage bucket and writes the resulting
 * public URL into a hidden input (`name`) so it submits with the surrounding form.
 */
export function ImageUpload({
  bucket, name, currentUrl, label = "Upload image", shape = "square",
}: {
  bucket: "team-logos" | "player-photos";
  name: string;
  currentUrl?: string | null;
  label?: string;
  shape?: "square" | "circle";
}) {
  const [url, setUrl] = useState<string>(currentUrl ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function onSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() ?? "png";
      const path = `${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage.from(bucket).upload(path, file, {
        cacheControl: "3600",
        upsert: false,
      });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      setUrl(data.publicUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  const rounded = shape === "circle" ? "rounded-full" : "rounded-lg";

  return (
    <div className="flex items-center gap-4">
      <div className={`grid h-16 w-16 place-items-center overflow-hidden border border-border bg-surface-2 ${rounded}`}>
        {url ? (
          <Image src={url} alt="" width={64} height={64} className="h-full w-full object-cover" />
        ) : (
          <span className="text-xl text-muted">🏀</span>
        )}
      </div>
      <div className="space-y-1">
        <input type="hidden" name={name} value={url} />
        <input ref={inputRef} type="file" accept="image/*" onChange={onSelect} className="hidden" />
        <button
          type="button" onClick={() => inputRef.current?.click()} disabled={busy}
          className="touch-btn rounded-lg border border-border px-3 py-2 text-sm hover:bg-surface-2 disabled:opacity-60"
        >
          {busy ? "Uploading…" : label}
        </button>
        {error && <p className="text-xs text-bad">{error}</p>}
      </div>
    </div>
  );
}
