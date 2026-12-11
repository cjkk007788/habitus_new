import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CopyLinkButton } from "@/components/copy-link-button";
import { ItemCover } from "@/components/item-cover";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES } from "@/lib/categories";
import { getPublicProfile } from "@/lib/public-profile";

export async function generateMetadata({ params }: PageProps<"/u/[username]">): Promise<Metadata> {
  const { username } = await params;
  const data = await getPublicProfile(username);
  if (!data) return { title: "페이지를 찾을 수 없어요" };

  const { profile } = data;
  const name = profile.display_name ?? profile.username;
  return {
    title: `${name}의 취향`,
    description: profile.bio ?? `${name}이(가) 좋아하는 영화, 책, 음악`,
  };
}

export default function PublicProfilePage({ params }: PageProps<"/u/[username]">) {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-6 py-10">
      <Suspense fallback={<div className="h-60" />}>
        <ProfileView params={params} />
      </Suspense>
    </main>
  );
}

async function ProfileView({ params }: Pick<PageProps<"/u/[username]">, "params">) {
  const { username } = await params;
  const data = await getPublicProfile(username);
  if (!data) notFound();

  const { profile, items } = data;
  const path = `/@${profile.username}`;
  const sections = CATEGORIES.map((c) => ({
    ...c,
    items: items.filter((i) => i.category === c.id),
  })).filter((s) => s.items.length > 0);

  return (
    <div className="space-y-12">
      <Suspense fallback={null}>
        <OwnerBar profileId={profile.id} />
      </Suspense>

      <header className="space-y-2">
        <p className="text-sm text-muted">@{profile.username}</p>
        <h1 className="text-3xl font-bold">{profile.display_name ?? profile.username}</h1>
        {profile.bio && <p className="text-lg">{profile.bio}</p>}
        <CopyLinkButton
          path={path}
          className="mt-3 rounded-full border border-line px-4 py-1.5 text-sm font-medium transition hover:border-foreground"
        />
      </header>

      {sections.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line py-12 text-center text-muted">
          아직 담은 취향이 없어요.
        </p>
      ) : (
        sections.map((section) => (
          <section key={section.id} className="space-y-4">
            <h2 className="font-bold">
              {section.emoji} {section.label}
            </h2>
            <ul className="grid grid-cols-3 gap-x-3 gap-y-6">
              {section.items.map((item) => (
                <li key={item.id} className="space-y-1.5">
                  <ItemCover src={item.image_url} title={item.title} aspect={section.aspect} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{item.title}</p>
                    {item.subtitle && <p className="truncate text-xs text-muted">{item.subtitle}</p>}
                    {item.comment && <p className="mt-1 text-xs leading-relaxed">“{item.comment}”</p>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      <footer className="border-t border-line pt-8 text-center">
        <Link href="/" className="text-sm text-muted hover:text-foreground">
          <span className="font-medium">Habitus</span>에서 나만의 취향 페이지 만들기 →
        </Link>
      </footer>
    </div>
  );
}

/** 본인 페이지를 보고 있을 때만 편집 버튼 표시 */
async function OwnerBar({ profileId }: { profileId: string }) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims?.sub !== profileId) return null;

  return (
    <div className="flex items-center justify-between rounded-xl bg-line/50 px-4 py-3 text-sm">
      <span className="text-muted">다른 사람에게 보이는 내 페이지예요</span>
      <Link href="/me" className="font-medium underline underline-offset-4">
        편집하기
      </Link>
    </div>
  );
}
