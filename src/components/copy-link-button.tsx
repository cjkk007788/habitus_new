"use client";

import { useState } from "react";

export function CopyLinkButton({ path, className = "" }: { path: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const url = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt("이 주소를 복사하세요", url);
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button type="button" onClick={copy} className={className}>
      {copied ? "✓ 복사했어요" : "🔗 링크 복사"}
    </button>
  );
}
