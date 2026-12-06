"use client";

import { Trophy, Target, ArrowUpRight, Flame } from "lucide-react";
import type { TodayHighlightsResponse } from "@/lib/api";

interface TodayHighlightsStripProps {
  highlights: TodayHighlightsResponse | null;
  currentCode: string;
  onSelectStock: (code: string) => void;
  onOpenTab: (tab: "leaderboard" | "reliable") => void;
}

export default function TodayHighlightsStrip({
  highlights,
  currentCode,
  onSelectStock,
  onOpenTab,
}: TodayHighlightsStripProps) {
  if (
    !highlights ||
    (highlights.top_overall_stocks.length === 0 &&
      highlights.top_hit_stocks.length === 0)
  ) {
    return null;
  }

  return (
    <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Today's Overall Score Top 5 */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
              오늘의 차트 점수 Top {highlights.top_overall_stocks.length}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              누르면 해당 종목의 3초 차트·일치율 성적표를 바로 확인합니다.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenTab("leaderboard")}
            className="text-[11px] font-bold text-amber-700 hover:underline inline-flex items-center gap-0.5 shrink-0"
          >
            Top 100 전체
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-1.5">
          {highlights.top_overall_stocks.slice(0, 5).map((item) => {
            const active = item.code === currentCode;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => onSelectStock(item.code)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition ${
                  active
                    ? "bg-amber-50 border-amber-400"
                    : "bg-slate-50/70 border-slate-200/80 hover:bg-amber-50/50 hover:border-amber-300"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-extrabold font-mono text-amber-700 w-5 shrink-0">
                    {item.rank}위
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">
                      {item.name}{" "}
                      <span className="font-mono font-normal text-[10px] text-slate-500">
                        {item.code}
                      </span>
                    </div>
                    {item.best_tech_name && (
                      <div className="text-[10px] text-slate-500 truncate">
                        최고 기법: {item.best_tech_name} (
                        {item.best_tech_rate?.toFixed(0)}%)
                      </div>
                    )}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-extrabold font-mono px-2 py-0.5 rounded-lg bg-rose-100 text-rose-700">
                    {item.overall_score.toFixed(1)}점
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Historical Hit-Rate Top 5 */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Target className="w-4 h-4 text-emerald-600 shrink-0" />
              과거 방향 일치율 상위 기업 Top {highlights.top_hit_stocks.length}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              최근 2년 동안 특정 알고리즘과 주가 방향이 가장 자주 일치한 기업입니다.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenTab("reliable")}
            className="text-[11px] font-bold text-emerald-700 hover:underline inline-flex items-center gap-0.5 shrink-0"
          >
            기법별 일치율 전체
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-1.5">
          {highlights.top_hit_stocks.slice(0, 5).map((item) => {
            const active = item.code === currentCode;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => onSelectStock(item.code)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition ${
                  active
                    ? "bg-emerald-50 border-emerald-400"
                    : "bg-slate-50/70 border-slate-200/80 hover:bg-emerald-50/50 hover:border-emerald-300"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-extrabold font-mono text-emerald-700 w-5 shrink-0">
                    {item.rank}위
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate flex items-center gap-1">
                      <Flame className="w-3 h-3 text-amber-500 shrink-0" />
                      <span className="truncate">{item.name}</span>
                      <span className="font-mono font-normal text-[10px] text-slate-500">
                        {item.code}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {item.best_tech_name} · 과거{" "}
                      {item.hit_count}/{item.total_judged}회 일치
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-extrabold font-mono px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800">
                    {item.hit_rate?.toFixed(1)}%
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
