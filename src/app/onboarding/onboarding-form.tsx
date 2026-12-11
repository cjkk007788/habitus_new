"use client";

import { useActionState } from "react";
import { createProfile, type OnboardingState } from "./actions";

export function OnboardingForm({ defaultDisplayName }: { defaultDisplayName: string }) {
  const [state, action, pending] = useActionState<OnboardingState, FormData>(createProfile, {
    error: null,
    username: "",
    displayName: defaultDisplayName,
  });

  return (
    <form action={action} className="space-y-6">
      <label className="block space-y-2">
        <span className="text-sm font-medium">아이디</span>
        <div className="flex items-center rounded-xl border border-line bg-background px-4 focus-within:border-foreground">
          <span className="text-muted">habitus.app/@</span>
          <input
            name="username"
            defaultValue={state.username}
            required
            autoFocus
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            pattern="[a-z0-9_]{3,20}"
            maxLength={20}
            placeholder="minji"
            className="w-full bg-transparent py-3 outline-none"
          />
        </div>
        <span className="block text-xs text-muted">영문 소문자, 숫자, 밑줄(_) 3~20자. 공유 링크 주소가 돼요.</span>
      </label>

      <label className="block space-y-2">
        <span className="text-sm font-medium">이름 <span className="text-muted">(선택)</span></span>
        <input
          name="displayName"
          defaultValue={state.displayName}
          maxLength={30}
          placeholder="페이지에 보일 이름"
          className="w-full rounded-xl border border-line bg-background px-4 py-3 outline-none focus:border-foreground"
        />
      </label>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full bg-foreground py-3 font-medium text-background disabled:opacity-50"
      >
        {pending ? "저장 중…" : "시작하기"}
      </button>
    </form>
  );
}
