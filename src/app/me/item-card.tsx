"use client";

import { useTransition } from "react";
import { ItemCover } from "@/components/item-cover";
import type { Item } from "@/types/database";
import { deleteItem, moveItem } from "./actions";

const controlClass =
  "flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-line hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent";

export function ItemCard({
  item,
  aspect,
  isFirst,
  isLast,
  onEdit,
}: {
  item: Item;
  aspect: string;
  isFirst: boolean;
  isLast: boolean;
  onEdit: () => void;
}) {
  const [pending, startTransition] = useTransition();

  const move = (direction: -1 | 1) => startTransition(() => moveItem(item.id, direction));
  const remove = () => {
    if (confirm(`'${item.title}'을(를) 삭제할까요?`)) startTransition(() => deleteItem(item.id));
  };

  return (
    <li className={`space-y-1.5 transition ${pending ? "opacity-40" : ""}`}>
      <button type="button" onClick={onEdit} className="block w-full text-left" aria-label={`${item.title} 수정`}>
        <ItemCover src={item.image_url} title={item.title} aspect={aspect} />
      </button>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{item.title}</p>
        {item.subtitle && <p className="truncate text-xs text-muted">{item.subtitle}</p>}
        {item.comment && <p className="mt-0.5 line-clamp-2 text-xs">{item.comment}</p>}
      </div>
      <div className="flex items-center gap-0.5">
        <button type="button" onClick={() => move(-1)} disabled={pending || isFirst} className={controlClass} aria-label="앞으로">
          ‹
        </button>
        <button type="button" onClick={() => move(1)} disabled={pending || isLast} className={controlClass} aria-label="뒤로">
          ›
        </button>
        <button type="button" onClick={remove} disabled={pending} className={`${controlClass} ml-auto text-xs`} aria-label="삭제">
          ✕
        </button>
      </div>
    </li>
  );
}
