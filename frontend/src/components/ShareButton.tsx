"use client";

import { useState } from "react";
import { Share2, Check } from "lucide-react";

interface ShareButtonProps {
  stockName?: string;
  stockCode?: string;
  score?: number;
  hitRate?: number | null;
  compact?: boolean;
}

export default function ShareButton({
  stockName,
  stockCode,
  score,
  hitRate,
  compact = false,
}: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "https://silvercowlab.com";
    const shareUrl = stockCode
      ? `${origin}/?code=${encodeURIComponent(stockCode)}`
      : origin;

    const title = stockName
      ? `${stockName}(${stockCode}) 백테스팅 성적표 | 50개 차트 알고리즘 확률 판독기`
      : "50개 차트 알고리즘 백테스팅 확률 판독기 | 실버카우";

    const parts: string[] = [];
    if (stockName) {
      parts.push(`${stockName}(${stockCode})`);
      if (score !== undefined) parts.push(`알고리즘 ${score.toFixed(1)}점`);
      if (hitRate !== null && hitRate !== undefined && hitRate > 0) {
        parts.push(`과거 백테스팅 일치율 ${hitRate.toFixed(1)}%`);
      }
    } else {
      parts.push("종목 입력 후 3초 만에 과거 10년 차트 점수·방향 일치율과 오늘의 랭킹을 확인하세요!");
    }
    const text = parts.join(" · ");

    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title, text, url: shareUrl });
        return;
      }
    } catch {
      // User cancelled or Web Share blocked -> fallback to clipboard copy
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const ta = document.createElement("textarea");
        ta.value = shareUrl;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore copy error
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className={`inline-flex items-center gap-1 rounded-full border transition whitespace-nowrap font-semibold ${
        copied
          ? "bg-emerald-50 border-emerald-300 text-emerald-700"
          : "bg-white border-slate-300 text-slate-700 hover:bg-slate-50 hover:border-amber-400"
      } ${compact ? "px-2 sm:px-3 py-1.5 text-[11px] sm:text-xs" : "px-3 py-1.5 text-xs rounded-xl"}`}
      title="링크 공유 / 주소 복사"
    >
      {copied ? (
        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
      ) : (
        <Share2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />
      )}
      {compact ? (
        <>
          <span className="sr-only sm:not-sr-only">
            {copied ? "링크 복사됨" : "공유하기"}
          </span>
          {copied && <span className="sm:hidden">복사됨</span>}
        </>
      ) : (
        <span>{copied ? "링크 복사됨" : "공유하기"}</span>
      )}
    </button>
  );
}
