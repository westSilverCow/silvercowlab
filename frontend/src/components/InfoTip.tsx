"use client";

import { useState } from "react";
import { HelpCircle } from "lucide-react";

interface InfoTipProps {
  title: string;
  content: string;
}

export default function InfoTip({ title, content }: InfoTipProps) {
  const [open, setOpen] = useState(false);

  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        onBlur={() => setTimeout(() => setOpen(false), 180)}
        aria-label={`${title} 도움말`}
        title={content}
        className="inline-flex items-center justify-center text-slate-400 hover:text-amber-600 transition p-0.5 rounded-full"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
      {open && (
        <div className="fixed sm:absolute left-4 right-4 sm:left-0 sm:right-auto top-auto sm:top-6 bottom-6 sm:bottom-auto z-50 sm:w-64 rounded-xl bg-white border border-amber-300 shadow-xl p-3 text-left">
          <div className="text-xs font-bold text-amber-700 mb-1">{title}</div>
          <p className="text-xs text-slate-700 leading-relaxed">{content}</p>
        </div>
      )}
    </span>
  );
}
