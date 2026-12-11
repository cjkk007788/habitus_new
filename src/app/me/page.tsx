import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { CopyLinkButton } from "@/components/copy-link-button";
import { SignOutButton } from "@/components/sign-out-button";
import { getSession } from "@/lib/auth";
import { CATEGORIES } from "@/lib/categories";
import type { Item } from "@/types/database";
import { CategorySection } from "./category-section";
import { ProfileEditor } from "./profile-editor";

export const metadata: Metadata = { title: "내 취향" };

export default function MePage() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-6 py-10">
      <Suspense fallback={<div className="h-40" />}>
        <MeContent />
      </Suspense>
    </main>
  );
}

async function MeContent() {
  const { supabase, user, profile } = await getSession();
  if (!user) redirect("/");
  if (!profile) redirect("/onboarding");

  const { data } = await supabase
    .from("items")
    .select("*")
    .eq("user_id", profile.id)
    .order("position")
    .order("created_at")
    .returns<Item[]>();
  const items = data ?? [];

  return (
    <div className="space-y-12">
      <div className="flex items-center justify-between gap-3 rounded-xl bg-line/50 px-4 py-3 text-sm">
        <span className="text-muted">✎ 편집 중</span>
        <div className="flex items-center gap-4">
          <CopyLinkButton path={`/@${profile.username}`} className="text-muted hover:text-foreground" />
          <Link href={`/@${profile.username}`} className="font-medium underline underline-offset-4">
            공개 페이지 보기 →
          </Link>
        </div>
      </div>

      <header className="flex items-start justify-between gap-4">
        <ProfileEditor profile={profile} />
        <SignOutButton />
      </header>

      <p className="-mt-8 text-xs text-muted">추가·수정·삭제한 내용은 바로 저장돼요.</p>

      {CATEGORIES.map(({ id }) => (
        <CategorySection key={id} userId={profile.id} category={id} items={items.filter((i) => i.category === id)} />
      ))}
    </div>
  );
}
