"use client";

import { useActionState, useState } from "react";
import type { Profile } from "@/types/database";
import { updateProfile, type ProfileFormState } from "./actions";

export function ProfileEditor({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState<ProfileFormState, FormData>(updateProfile, {
    error: null,
    savedAt: 0,
  });
  // 편집을 연 시점의 savedAt. 저장에 성공하면 savedAt이 바뀌어 자동으로 닫힘
  const [openedAt, setOpenedAt] = useState<number | null>(null);
  const isEditing = openedAt !== null && openedAt === state.savedAt;

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");

  const open = () => {
    setDisplayName(profile.display_name ?? "");
    setBio(profile.bio ?? "");
    setOpenedAt(state.savedAt);
  };

  if (!isEditing) {
    return (
      <div className="space-y-1">
        <p className="text-sm text-muted">@{profile.username}</p>
        <h1 className="text-2xl font-bold">{profile.display_name ?? profile.username}</h1>
        <p className={profile.bio ? "" : "text-muted"}>{profile.bio ?? "한 줄 소개를 적어보세요"}</p>
        <button
          type="button"
          onClick={open}
          className="mt-2 rounded-full border border-line px-4 py-1.5 text-sm font-medium transition hover:border-foreground"
        >
          ✎ 이름·소개 수정
        </button>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-3">
      <p className="text-sm text-muted">@{profile.username}</p>
      <input
        name="displayName"
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        maxLength={30}
        placeholder="이름"
        className="w-full rounded-xl border border-line bg-background px-4 py-2.5 font-bold outline-none focus:border-foreground"
      />
      <div>
        <input
          name="bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={80}
          placeholder="한 줄 소개 (예: 느린 영화, 오래된 재즈)"
          className="w-full rounded-xl border border-line bg-background px-4 py-2.5 outline-none focus:border-foreground"
        />
        <p className="mt-1 text-right text-xs text-muted">{bio.length}/80</p>
      </div>
      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background disabled:opacity-50"
        >
          {pending ? "저장 중…" : "저장"}
        </button>
        <button type="button" onClick={() => setOpenedAt(null)} className="px-3 text-sm text-muted">
          취소
        </button>
      </div>
    </form>
  );
}
