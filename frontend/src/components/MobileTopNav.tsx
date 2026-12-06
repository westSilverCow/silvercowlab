"use client";

import Link from "next/link";
import {
  BarChart3,
  ShieldCheck,
  Trophy,
  GraduationCap,
  Compass,
} from "lucide-react";

export type TopNavKey =
  | "analyze"
  | "reliable"
  | "leaderboard"
  | "encyclopedia"
  | "guides";

interface MobileTopNavProps {
  activeKey: TopNavKey;
  onSelectTab?: (tab: Exclude<TopNavKey, "guides">) => void;
}

const NAV_ITEMS: {
  key: TopNavKey;
  label: string;
  href: string;
  Icon: typeof BarChart3;
}[] = [
  { key: "analyze", label: "판독기", href: "/", Icon: BarChart3 },
  {
    key: "reliable",
    label: "일치율",
    href: "/?tab=reliable",
    Icon: ShieldCheck,
  },
  {
    key: "leaderboard",
    label: "Top100",
    href: "/?tab=leaderboard",
    Icon: Trophy,
  },
  {
    key: "encyclopedia",
    label: "백과",
    href: "/?tab=encyclopedia",
    Icon: GraduationCap,
  },
  { key: "guides", label: "가이드", href: "/guides", Icon: Compass },
];

export default function MobileTopNav({
  activeKey,
  onSelectTab,
}: MobileTopNavProps) {
  return (
    <nav
      aria-label="모바일 상단 메뉴"
      className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs"
    >
      <div className="grid grid-cols-5 h-13 max-w-lg mx-auto px-1">
        {NAV_ITEMS.map(({ key, label, href, Icon }) => {
          const isActive = activeKey === key;
          const isGuides = key === "guides";
          const colorClass = isActive
            ? isGuides
              ? "text-emerald-700"
              : "text-amber-600"
            : "text-slate-500 hover:text-slate-800";

          const content = (
            <span className="flex flex-col items-center justify-center gap-0.5 w-full h-full relative py-1">
              <span
                className={`px-2.5 py-0.5 rounded-full transition ${
                  isActive
                    ? isGuides
                      ? "bg-emerald-50"
                      : "bg-amber-50"
                    : ""
                }`}
              >
                <Icon
                  className="w-[17px] h-[17px]"
                  strokeWidth={isActive ? 2.4 : 2}
                />
              </span>
              <span
                className={`text-[10px] leading-none tracking-tight ${
                  isActive ? "font-extrabold" : "font-medium"
                }`}
              >
                {label}
              </span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className={`absolute bottom-0 w-8 h-0.5 rounded-full ${
                    isGuides ? "bg-emerald-600" : "bg-amber-500"
                  }`}
                />
              )}
            </span>
          );

          if (!isGuides && onSelectTab) {
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  onSelectTab(key);
                  if (typeof window !== "undefined") {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }
                }}
                className={`flex items-center justify-center focus:outline-none ${colorClass}`}
                aria-current={isActive ? "page" : undefined}
              >
                {content}
              </button>
            );
          }

          return (
            <Link
              key={key}
              href={href}
              className={`flex items-center justify-center focus:outline-none ${colorClass}`}
              aria-current={isActive ? "page" : undefined}
            >
              {content}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
