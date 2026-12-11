"use client";

import { useState } from "react";
import { getCategory, MAX_ITEMS_PER_CATEGORY } from "@/lib/categories";
import type { Item, ItemCategory } from "@/types/database";
import { ItemCard } from "./item-card";
import { ItemDialog } from "./item-dialog";

export function CategorySection({
  userId,
  category,
  items,
}: {
  userId: string;
  category: ItemCategory;
  items: Item[];
}) {
  const meta = getCategory(category);
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const isFull = items.length >= MAX_ITEMS_PER_CATEGORY;

  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h2 className="font-bold">
          {meta.emoji} {meta.label}
        </h2>
        <span className="text-xs text-muted">
          {items.length}/{MAX_ITEMS_PER_CATEGORY}
        </span>
      </div>

      <ul className="grid grid-cols-3 gap-x-3 gap-y-5">
        {items.map((item, index) => (
          <ItemCard
            key={item.id}
            item={item}
            aspect={meta.aspect}
            isFirst={index === 0}
            isLast={index === items.length - 1}
            onEdit={() => setEditing(item)}
          />
        ))}
        {!isFull && (
          <li>
            <button
              type="button"
              onClick={() => setEditing("new")}
              className={`${meta.aspect} flex w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-line text-muted transition hover:border-foreground hover:text-foreground`}
            >
              <span className="text-2xl leading-none">+</span>
              <span className="text-xs">{items.length === 0 ? `첫 ${meta.label} 담기` : "추가"}</span>
            </button>
          </li>
        )}
      </ul>

      {editing && (
        <ItemDialog
          key={editing === "new" ? "new" : editing.id}
          userId={userId}
          category={category}
          item={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}
