"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { ItemCover } from "@/components/item-cover";
import { getCategory } from "@/lib/categories";
import { ITEM_IMAGES_BUCKET, storagePathFromUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/client";
import type { Item, ItemCategory } from "@/types/database";
import { saveItem, type ItemFormState } from "./actions";
import { ImagePicker } from "./image-picker";

const inputClass =
  "w-full rounded-xl border border-line bg-background px-4 py-2.5 outline-none focus:border-foreground";

export function ItemDialog({
  userId,
  category,
  item,
  onClose,
}: {
  userId: string;
  category: ItemCategory;
  item: Item | null;
  onClose: () => void;
}) {
  const meta = getCategory(category);
  const ref = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState<ItemFormState, FormData>(saveItem, {
    error: null,
    savedAt: 0,
  });

  const [title, setTitle] = useState(item?.title ?? "");
  const [subtitle, setSubtitle] = useState(item?.subtitle ?? "");
  const [imageUrl, setImageUrl] = useState(item?.image_url ?? "");
  const [comment, setComment] = useState(item?.comment ?? "");

  // 이 창에서 새로 올린 파일들. 닫을 때 최종적으로 저장되지 않은 것은 지움
  const uploadsRef = useRef<string[]>([]);

  const handleClose = () => {
    const keep = state.savedAt ? storagePathFromUrl(imageUrl) : null;
    const orphans = uploadsRef.current.filter((path) => path !== keep);
    if (orphans.length) {
      createClient().storage.from(ITEM_IMAGES_BUCKET).remove(orphans).catch(console.error);
    }
    onClose();
  };

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  useEffect(() => {
    if (state.savedAt) ref.current?.close();
  }, [state.savedAt]);

  return (
    <dialog
      ref={ref}
      onClose={handleClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      className="m-auto w-[min(92vw,420px)] rounded-2xl bg-background p-0 text-foreground backdrop:bg-black/50"
    >
      <form action={action} className="space-y-4 p-6">
        <h2 className="text-lg font-bold">
          {meta.emoji} {meta.label} {item ? "수정" : "추가"}
        </h2>

        <input type="hidden" name="id" value={item?.id ?? ""} />
        <input type="hidden" name="category" value={category} />

        <div className="flex gap-4">
          <div className="w-24 shrink-0">
            <ItemCover src={imageUrl} title={title || "미리보기"} aspect={meta.aspect} />
          </div>
          <div className="flex-1 space-y-3">
            <input
              name="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={200}
              placeholder="제목"
              autoFocus
              className={inputClass}
            />
            <input
              name="subtitle"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              maxLength={200}
              placeholder={`${meta.subtitleLabel} (선택)`}
              className={inputClass}
            />
          </div>
        </div>

        <ImagePicker
          userId={userId}
          value={imageUrl}
          onChange={setImageUrl}
          onUploaded={(path) => uploadsRef.current.push(path)}
        />

        <div>
          <input
            name="comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={100}
            placeholder="한 줄 코멘트 (선택)"
            className={inputClass}
          />
          <p className="mt-1 text-right text-xs text-muted">{comment.length}/100</p>
        </div>

        {state.error && <p className="text-sm text-red-600">{state.error}</p>}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => ref.current?.close()} className="px-4 text-sm text-muted">
            취소
          </button>
          <button
            type="submit"
            disabled={pending}
            className="rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background disabled:opacity-50"
          >
            {pending ? "저장 중…" : "저장"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
