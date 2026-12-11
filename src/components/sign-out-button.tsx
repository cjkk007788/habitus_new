import { signOut } from "@/app/auth/actions";

export function SignOutButton() {
  return (
    <form action={signOut}>
      <button type="submit" className="text-sm text-muted underline-offset-4 hover:underline">
        로그아웃
      </button>
    </form>
  );
}
