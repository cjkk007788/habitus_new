import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-6 py-16 text-center">
      <p className="text-4xl">🫥</p>
      <h1 className="text-xl font-bold">없는 페이지예요</h1>
      <p className="text-muted">아이디를 다시 확인해 주세요.</p>
      <Link href="/" className="mt-4 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background">
        Habitus 홈으로
      </Link>
    </main>
  );
}
