import Link from "next/link";
import { Suspense } from "react";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { getSession } from "@/lib/auth";

const categories = [
  { emoji: "🎬", label: "영화" },
  { emoji: "📚", label: "책" },
  { emoji: "🎵", label: "음악" },
];

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-10 px-6 py-16">
      <div className="space-y-3">
        <p className="text-sm tracking-widest text-muted uppercase">Habitus</p>
        <h1 className="text-3xl leading-tight font-bold">
          나를 만든 영화, 책, 음악을
          <br />
          한 페이지에.
        </h1>
        <p className="text-muted">좋아하는 것들을 모아두고 링크 하나로 공유하세요.</p>
      </div>

      <ul className="grid grid-cols-3 gap-3">
        {categories.map(({ emoji, label }) => (
          <li
            key={label}
            className="flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-xl border border-line"
          >
            <span className="text-3xl">{emoji}</span>
            <span className="text-sm text-muted">{label}</span>
          </li>
        ))}
      </ul>

      <Suspense fallback={<div className="h-[50px] rounded-full bg-line/50" />}>
        <AuthAction searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function AuthAction({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const [{ error }, { user, profile }] = await Promise.all([searchParams, getSession()]);

  if (user) {
    return (
      <Link
        href={profile ? "/me" : "/onboarding"}
        className="rounded-full bg-foreground py-3 text-center font-medium text-background"
      >
        {profile ? "내 취향 페이지로" : "아이디 정하고 시작하기"}
      </Link>
    );
  }

  return (
    <div className="space-y-3">
      <GoogleSignInButton />
      {error === "login" && (
        <p className="text-center text-sm text-red-600">로그인에 실패했어요. 다시 시도해 주세요.</p>
      )}
    </div>
  );
}
