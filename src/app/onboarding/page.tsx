import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "@/lib/auth";
import { OnboardingForm } from "./onboarding-form";

export const metadata: Metadata = { title: "아이디 정하기" };

export default function OnboardingPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-8 px-6 py-16">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">반가워요!</h1>
        <p className="text-muted">내 취향 페이지에 쓸 아이디를 정해 주세요.</p>
      </div>
      <Suspense fallback={<div className="h-64" />}>
        <Gate />
      </Suspense>
    </main>
  );
}

async function Gate() {
  const { user, profile } = await getSession();
  if (!user) redirect("/");
  if (profile) redirect("/me");

  const meta = (user.user_metadata ?? {}) as { full_name?: string; name?: string };
  return <OnboardingForm defaultDisplayName={meta.full_name ?? meta.name ?? ""} />;
}
