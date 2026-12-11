"use client";

import { useState } from "react";
import { normalizeImageUrl } from "@/lib/image-url";

/** 아이템 이미지. 이미지가 없거나 깨지면 제목으로 대체 */
export function ItemCover({
  src,
  title,
  aspect,
}: {
  src: string | null;
  title: string;
  aspect: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const url = normalizeImageUrl(src);
  const showImage = url && failedSrc !== url;

  return (
    <div className={`${aspect} relative w-full overflow-hidden rounded-lg border border-line bg-line/40`}>
      {showImage ? (
        // 외부 이미지 URL을 그대로 쓰므로 next/image 대신 img 사용
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(url)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center p-3 text-center text-sm leading-snug font-medium break-keep text-muted">
          {title}
        </div>
      )}
    </div>
  );
}
