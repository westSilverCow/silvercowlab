"use client";

interface MascotLoaderProps {
  message?: string;
  subMessage?: string;
  variant?: "card" | "overlay" | "inline" | "fullscreen";
  className?: string;
}

export default function MascotLoader({
  message = "실버카우가 분석 중이에요...",
  subMessage = "잠시만 기다려 주세요!",
  variant = "card",
  className = "",
}: MascotLoaderProps) {
  if (variant === "inline") {
    return (
      <div
        className={`inline-flex items-center gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-full px-3 py-1.5 shadow-2xs ${className}`}
      >
        <div className="relative w-6 h-6 shrink-0">
          <span className="absolute inset-0 rounded-full border-2 border-dashed border-amber-400 animate-[spin_3s_linear_infinite]" />
          <img
            src="/silvercow-mascot.jpg"
            alt="로딩 중인 실버카우"
            className="w-full h-full rounded-full object-cover object-top p-0.5 animate-mascot-bob"
          />
        </div>
        <span className="font-semibold whitespace-nowrap">{message}</span>
      </div>
    );
  }

  if (variant === "overlay") {
    return (
      <div
        className={`absolute inset-0 z-20 bg-white/80 backdrop-blur-[2px] flex flex-col items-center justify-center rounded-xl p-4 text-center ${className}`}
      >
        <div className="relative w-16 h-16 sm:w-20 sm:h-20 mb-3">
          <span className="absolute -inset-1 rounded-full border-2 border-dashed border-amber-400 animate-[spin_3s_linear_infinite]" />
          <div className="w-full h-full rounded-full bg-amber-50 p-1 shadow-md overflow-hidden animate-mascot-bob">
            <img
              src="/silvercow-mascot.jpg"
              alt="열심히 계산 중인 실버카우"
              className="w-full h-full rounded-full object-cover object-top"
            />
          </div>
          <span className="absolute -top-1 -right-1 text-sm animate-pulse">✨</span>
        </div>
        <div className="text-sm font-bold text-slate-900">{message}</div>
        {subMessage && (
          <div className="text-xs text-slate-500 mt-1">{subMessage}</div>
        )}
      </div>
    );
  }

  if (variant === "fullscreen") {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-[2px] flex items-center justify-center p-4 ${className}`}
      >
        <div className="w-full max-w-xs bg-white border-2 border-amber-300 rounded-3xl px-5 py-6 shadow-2xl flex flex-col items-center text-center">
          <div className="relative w-20 h-20 mb-3.5">
            <span className="absolute -inset-1.5 rounded-full border-2 border-dashed border-amber-400 animate-[spin_3s_linear_infinite]" />
            <div className="w-full h-full rounded-full bg-amber-50 p-1 shadow-md overflow-hidden animate-mascot-bob">
              <img
                src="/silvercow-mascot.jpg"
                alt="열심히 분석 중인 실버카우"
                className="w-full h-full rounded-full object-cover object-top"
              />
            </div>
            <span className="absolute -top-1 -right-1 text-base animate-pulse">✨</span>
          </div>
          <div className="text-sm font-extrabold text-slate-900 leading-snug">
            {message}
          </div>
          {subMessage && (
            <div className="text-[11px] text-slate-500 mt-1.5 leading-relaxed">
              {subMessage}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center text-center py-7 px-4 rounded-2xl bg-gradient-to-br from-amber-50/80 via-white to-orange-50/60 border border-amber-200/80 shadow-xs ${className}`}
    >
      <div className="relative w-16 h-16 sm:w-20 sm:h-20 mb-3">
        <span className="absolute -inset-1 rounded-full border-2 border-dashed border-amber-400 animate-[spin_3s_linear_infinite]" />
        <div className="w-full h-full rounded-full bg-white p-1 shadow-sm overflow-hidden animate-mascot-bob">
          <img
            src="/silvercow-mascot.jpg"
            alt="열심히 계산 중인 실버카우"
            className="w-full h-full rounded-full object-cover object-top"
          />
        </div>
        <span className="absolute -top-1 -right-1 text-sm animate-pulse">✨</span>
      </div>
      <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
        <span>{message}</span>
      </div>
      {subMessage && (
        <p className="text-xs text-slate-500 mt-1">{subMessage}</p>
      )}
    </div>
  );
}
