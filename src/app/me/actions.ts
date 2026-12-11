"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { CATEGORY_IDS, MAX_ITEMS_PER_CATEGORY } from "@/lib/categories";
import { normalizeImageUrl } from "@/lib/image-url";
import { ITEM_IMAGES_BUCKET, storagePathFromUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import type { ItemCategory } from "@/types/database";

type ServerClient = Awaited<ReturnType<typeof createClient>>;

/** 우리 Storage에 올린 이미지면 파일도 삭제 (외부 링크는 무시) */
async function removeStoredImage(supabase: ServerClient, url: string | null | undefined) {
  const path = storagePathFromUrl(url);
  if (!path) return;
  const { error } = await supabase.storage.from(ITEM_IMAGES_BUCKET).remove([path]);
  if (error) console.error("removeStoredImage", error);
}

async function requireUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/");
  return { supabase, userId: data.claims.sub };
}

const text = (formData: FormData, key: string, max: number) =>
  String(formData.get(key) ?? "").trim().slice(0, max);

// ── 아이템 추가/수정 ──────────────────────────────────────

export type ItemFormState = { error: string | null; savedAt: number };

export async function saveItem(prev: ItemFormState, formData: FormData): Promise<ItemFormState> {
  const fail = (error: string) => ({ ...prev, error });

  const id = text(formData, "id", 64) || null;
  const category = text(formData, "category", 10) as ItemCategory;
  const title = text(formData, "title", 200);
  const subtitle = text(formData, "subtitle", 200) || null;
  const rawImageUrl = text(formData, "imageUrl", 2000);
  const imageUrl = normalizeImageUrl(rawImageUrl);
  const comment = text(formData, "comment", 100) || null;

  if (!CATEGORY_IDS.includes(category)) return fail("잘못된 카테고리예요.");
  if (!title) return fail("제목을 입력해 주세요.");
  if (rawImageUrl && !imageUrl) {
    return fail("이미지 주소를 확인해 주세요. https:// 로 시작하는 이미지 주소여야 해요.");
  }

  const { supabase, userId } = await requireUser();
  const fields = { title, subtitle, image_url: imageUrl, comment };

  if (id) {
    const { data: before } = await supabase
      .from("items")
      .select("image_url")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();

    const { error } = await supabase
      .from("items")
      .update(fields)
      .eq("id", id)
      .eq("user_id", userId);
    if (error) {
      console.error("saveItem(update)", error);
      return fail("저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
    // 이미지를 바꿨으면 이전에 올린 파일 정리
    if (before?.image_url && before.image_url !== imageUrl) {
      await removeStoredImage(supabase, before.image_url);
    }
  } else {
    const { data: existing } = await supabase
      .from("items")
      .select("position")
      .eq("user_id", userId)
      .eq("category", category);
    if ((existing?.length ?? 0) >= MAX_ITEMS_PER_CATEGORY) {
      return fail(`카테고리마다 ${MAX_ITEMS_PER_CATEGORY}개까지 담을 수 있어요.`);
    }
    const position = Math.max(-1, ...(existing ?? []).map((i) => i.position)) + 1;

    const { error } = await supabase
      .from("items")
      .insert({ ...fields, user_id: userId, category, position });
    if (error) {
      if (error.code === "23514" && error.message.includes("item limit")) {
        return fail(`카테고리마다 ${MAX_ITEMS_PER_CATEGORY}개까지 담을 수 있어요.`);
      }
      console.error("saveItem(insert)", error);
      return fail("저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
    }
  }

  refresh();
  return { error: null, savedAt: Date.now() };
}

// ── 삭제 ─────────────────────────────────────────────────

export async function deleteItem(id: string) {
  const { supabase, userId } = await requireUser();
  const { data: deleted, error } = await supabase
    .from("items")
    .delete()
    .eq("id", id)
    .eq("user_id", userId)
    .select("image_url")
    .maybeSingle();
  if (error) console.error("deleteItem", error);
  await removeStoredImage(supabase, deleted?.image_url);
  refresh();
}

// ── 순서 변경: 같은 카테고리 안에서 앞/뒤로 한 칸 ──────────

export async function moveItem(id: string, direction: -1 | 1) {
  const { supabase, userId } = await requireUser();

  const { data: target } = await supabase
    .from("items")
    .select("category")
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (!target) return;

  const { data: list } = await supabase
    .from("items")
    .select("id, position")
    .eq("user_id", userId)
    .eq("category", target.category)
    .order("position")
    .order("created_at");
  if (!list) return;

  const from = list.findIndex((i) => i.id === id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= list.length) return;

  const ordered = [...list];
  [ordered[from], ordered[to]] = [ordered[to], ordered[from]];

  // 위치가 바뀐 항목만 0..n-1로 다시 매김
  const updates = ordered
    .map((item, index) => ({ ...item, index }))
    .filter((item) => item.position !== item.index)
    .map((item) =>
      supabase.from("items").update({ position: item.index }).eq("id", item.id).eq("user_id", userId),
    );
  const results = await Promise.all(updates);
  results.forEach(({ error }) => error && console.error("moveItem", error));

  refresh();
}

// ── 프로필(이름, 한 줄 소개) ──────────────────────────────

export type ProfileFormState = { error: string | null; savedAt: number };

export async function updateProfile(
  prev: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const displayName = text(formData, "displayName", 30) || null;
  const bio = text(formData, "bio", 80) || null;

  const { supabase, userId } = await requireUser();
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: displayName, bio })
    .eq("id", userId);
  if (error) {
    console.error("updateProfile", error);
    return { ...prev, error: "저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }

  refresh();
  return { error: null, savedAt: Date.now() };
}
