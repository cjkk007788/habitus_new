"use client";

import { useRef, useState } from "react";
import { compressImage } from "@/lib/compress-image";
import { ITEM_IMAGES_BUCKET, storagePathFromUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/client";

const MAX_FILE_BYTES = 20 * 1024 * 1024; // 원본 20MB까지 (변환 후 보통 300KB 이하)

/** 사진 올리기 또는 이미지 주소 붙여넣기. 올린 파일 경로는 onUploaded로 알려서 정리할 수 있게 함 */
export function ImagePicker({
  userId,
  value,
  onChange,
  onUploaded,
}: {
  userId: string;
  value: string;
  onChange: (url: string) => void;
  onUploaded: (path: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isUploaded = storagePathFromUrl(value) !== null;

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) return setError("이미지 파일만 올릴 수 있어요.");
    if (file.size > MAX_FILE_BYTES) return setError("20MB 이하의 사진만 올릴 수 있어요.");

    setUploading(true);
    try {
      const blob = await compressImage(file);
      const path = `${userId}/${crypto.randomUUID()}.jpg`;
      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from(ITEM_IMAGES_BUCKET)
        .upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
      if (uploadError) throw uploadError;

      onUploaded(path);
      onChange(supabase.storage.from(ITEM_IMAGES_BUCKET).getPublicUrl(path).data.publicUrl);
    } catch (e) {
      console.error("upload", e);
      setError(e instanceof Error && e.message.includes("사진") ? e.message : "사진을 올리지 못했어요. 다시 시도해 주세요.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <input type="hidden" name="imageUrl" value={value} />
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="shrink-0 rounded-xl border border-line px-4 py-2.5 text-sm font-medium transition hover:border-foreground disabled:opacity-50"
        >
          {uploading ? "올리는 중…" : "📷 사진 올리기"}
        </button>

        {isUploaded ? (
          <div className="flex flex-1 items-center justify-between rounded-xl bg-line/50 px-4 py-2.5 text-sm">
            <span className="text-muted">올린 사진 사용 중</span>
            <button type="button" onClick={() => onChange("")} className="text-muted underline underline-offset-4">
              지우기
            </button>
          </div>
        ) : (
          <input
            type="url"
            inputMode="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="또는 이미지 주소 붙여넣기"
            className="w-full min-w-0 rounded-xl border border-line bg-background px-4 py-2.5 text-sm outline-none focus:border-foreground"
          />
        )}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
