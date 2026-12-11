import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "@/components/sign-out-button";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "내 취향" };

export default function MePage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-6 py-10">
      <Suspense fallback={<div className="h-40" />}>
        <MeContent />
      </Suspense>
    </main>
  );
}

async function MeContent() {
  const { user, profile } = await getSession();
  if (!user) redirect("/");
  if (!profile) redirect("/onboarding");

  return (
    <div className="space-y-10">
      <header className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted">@{profile.username}</p>
          <h1 className="text-2xl font-bold">{profile.display_name ?? profile.username}</h1>
        </div>
        <SignOutButton />
      </header>

      {["🎬 영화", "📚 책", "🎵 음악"].map((label) => (
        <section key={label} className="space-y-3">
          <h2 className="font-medium">{label}</h2>
          <div className="rounded-xl border border-dashed border-line py-8 text-center text-sm text-muted">
            Phase 3에서 아이템 추가 기능이 들어와요
          </div>
        </section>
      ))}
    </div>
  );
}
