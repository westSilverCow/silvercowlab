"use client";

import { useMemo, useState } from "react";
import { Award, LineChart, ChevronDown, ChevronUp } from "lucide-react";
import type { TechniqueAccuracyRank, Timeframe } from "@/lib/api";
import InfoTip from "@/components/InfoTip";
import MascotLoader from "@/components/MascotLoader";

interface TechniqueFitRankingPanelProps {
  stockName: string;
  timeframe: Timeframe;
  rankings?: TechniqueAccuracyRank[];
  loading: boolean;
  focusedTechId?: string | null;
  onFocusTechIdOnChart?: (techId: string) => void;
}

type SortKey = "reliability" | "hit_rate" | "samples";

function rankMedal(rank: number): string {
  if (rank === 1) return "🥇 1위";
  if (rank === 2) return "🥈 2위";
  if (rank === 3) return "🥉 3위";
  return `${rank}위`;
}

export default function TechniqueFitRankingPanel({
  stockName,
  timeframe,
  rankings = [],
  loading,
  focusedTechId,
  onFocusTechIdOnChart,
}: TechniqueFitRankingPanelProps) {
  const [sortBy, setSortBy] = useState<SortKey>("reliability");
  const [catFilter, setCatFilter] = useState<string>("all");
  const [expandedAll, setExpandedAll] = useState(false);

  const categories = useMemo(() => {
    const map = new Map<string, string>();
    rankings.forEach((r) => {
      if (!map.has(r.category_key)) map.set(r.category_key, r.category);
    });
    return Array.from(map.entries());
  }, [rankings]);

  const sortedList = useMemo(() => {
    const filtered = rankings.filter(
      (r) => catFilter === "all" || r.category_key === catFilter
    );
    const list = [...filtered];
    if (sortBy === "hit_rate") {
      list.sort(
        (a, b) =>
          (b.total_judged > 0 ? 1 : 0) - (a.total_judged > 0 ? 1 : 0) ||
          b.hit_rate - a.hit_rate ||
          b.total_judged - a.total_judged
      );
    } else if (sortBy === "samples") {
      list.sort(
        (a, b) => b.total_judged - a.total_judged || b.hit_rate - a.hit_rate
      );
    } else {
      list.sort((a, b) => a.rank - b.rank);
    }
    return list;
  }, [rankings, catFilter, sortBy]);

  if (loading && rankings.length === 0) {
    return (
      <MascotLoader
        message="실버카우가 50개 기법의 과거 10년 통계 순위(1~50위)를 정리 중이에요!"
        subMessage="과거 날짜별로 어떤 기법이 실제 주가 흐름과 자주 같았는지 세어보고 있습니다."
      />
    );
  }

  if (rankings.length === 0) return null;

  const top3 = rankings.slice(0, 3);
  const visibleList = expandedAll ? sortedList : sortedList.slice(0, 15);
  const nextHorizonLabel = timeframe === "M" ? "다음 달" : "다음 주";

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
      {loading && (
        <div className="flex justify-center sm:justify-start">
          <MascotLoader
            variant="inline"
            message="실버카우가 50종 기법 1~50위 순위를 새로 계산 중..."
          />
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-500 shrink-0" />
            {stockName} 과거 통계 기준 50종 지표 순위 (1위~50위)
            <InfoTip
              title="1위~50위 순위는 어떻게 정해지나요?"
              content="예: 우연히 딱 1번 나와서 1번 같았던(100%) 지표보다, 20번 중 15번 같았던(75%) 지표가 통계적으로 더 꾸준해요. 그래서 비율(%)과 횟수(표본 수)를 함께 고려한 점수로 줄을 세웠습니다. 미래 추천이나 보장은 아니며 참고용 통계입니다."
            />
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            과거 10년 동안 이 종목에서 각 기법 점수(60점↑ 오름 / 45점↓ 내림)와 {nextHorizonLabel} 주가 방향이 얼마나 자주 같았는지 비교합니다. (교육·통계 참고용)
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { key: "reliability", label: "종합 균형 순 (횟수+비율)" },
              { key: "hit_rate", label: "방향 일치율(%) 순" },
              { key: "samples", label: "자주 나온 순 (횟수)" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setSortBy(opt.key)}
              className={`px-3 py-1.5 rounded-full text-xs border transition ${
                sortBy === opt.key
                  ? "bg-amber-500 text-white border-amber-500 font-bold shadow-2xs"
                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Top 3 Highlight Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {top3.map((r) => (
          <div
            key={r.id}
            className="bg-gradient-to-br from-amber-50 via-white to-orange-50/50 border border-amber-200 rounded-2xl p-3.5 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-amber-800 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded-full">
                {rankMedal(r.rank)}
              </span>
              <span className="text-[11px] font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                종합점 {r.reliability_score.toFixed(1)}
              </span>
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">{r.name}</div>
              <div className="text-[11px] text-slate-500">{r.category}</div>
            </div>
            <div className="flex items-baseline justify-between gap-2 pt-1 border-t border-amber-200/60">
              <div className="text-xs text-slate-700">
                <strong className="font-mono text-emerald-700">
                  {r.total_judged}회 중 {r.hit_count}회 일치
                </strong>
                <span className="text-slate-500"> (반대 {r.miss_count}회)</span>
              </div>
              <span className="text-base font-extrabold font-mono text-rose-600">
                {r.total_judged > 0 ? `${r.hit_rate.toFixed(1)}%` : "-"}
              </span>
            </div>
            {onFocusTechIdOnChart && (
              <button
                type="button"
                onClick={() => onFocusTechIdOnChart(r.id)}
                className="w-full py-1.5 rounded-xl text-[11px] font-semibold bg-white border border-amber-300 text-amber-800 hover:bg-amber-50 flex items-center justify-center gap-1 transition"
              >
                <LineChart className="w-3.5 h-3.5" />
                {focusedTechId === r.id ? "차트에 표시 중" : "이 기법 차트에서 보기"}
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setCatFilter("all")}
          className={`text-xs px-3 py-1.5 rounded-full border whitespace-nowrap transition ${
            catFilter === "all"
              ? "bg-slate-900 text-white border-slate-900 font-bold"
              : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
          }`}
        >
          전체 ({rankings.length}종)
        </button>
        {categories.map(([key, name]) => (
          <button
            key={key}
            type="button"
            onClick={() => setCatFilter(key)}
            className={`text-xs px-3 py-1.5 rounded-full border whitespace-nowrap transition ${
              catFilter === key
                ? "bg-slate-900 text-white border-slate-900 font-bold"
                : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
            }`}
          >
            {name.replace(/^\d+\.\s*/, "")}
          </button>
        ))}
      </div>

      {/* Mobile Cards */}
      <div className="space-y-2.5 md:hidden">
        {visibleList.map((r, idx) => {
          const displayRank = sortBy === "reliability" && catFilter === "all" ? r.rank : idx + 1;
          const isFocused = focusedTechId === r.id;
          return (
            <div
              key={r.id}
              className={`border rounded-xl p-3 space-y-2 ${
                isFocused
                  ? "bg-amber-50/70 border-amber-400"
                  : "bg-slate-50 border-slate-200"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  <span
                    className={`text-xs font-extrabold font-mono px-2 py-0.5 rounded-lg shrink-0 ${
                      r.rank <= 3
                        ? "bg-amber-100 text-amber-800 border border-amber-300"
                        : r.rank >= 40
                          ? "bg-slate-200 text-slate-600"
                          : "bg-white text-slate-700 border border-slate-200"
                    }`}
                  >
                    {rankMedal(displayRank)}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 leading-snug">
                      {r.name}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {r.category.replace(/^\d+\.\s*/, "")} · 현재{" "}
                      <strong className="text-slate-700">
                        {r.current_score !== null && r.current_score !== undefined
                          ? `${r.current_score.toFixed(0)}점(${r.current_signal_label})`
                          : "미감지"}
                      </strong>
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div
                    className={`text-base font-extrabold font-mono ${
                      r.total_judged === 0
                        ? "text-slate-400"
                        : r.hit_rate >= 60
                          ? "text-emerald-700"
                          : r.hit_rate <= 45
                            ? "text-sky-700"
                            : "text-amber-700"
                    }`}
                  >
                    {r.total_judged > 0 ? `${r.hit_rate.toFixed(1)}%` : "-"}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    종합점 {r.reliability_score.toFixed(1)}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-white border border-slate-200/80 rounded-lg px-2.5 py-1.5">
                {r.total_judged > 0 ? (
                  <span>
                    총 <strong>{r.total_judged}회</strong> 중{" "}
                    <strong className="text-emerald-700">{r.hit_count}회 일치</strong> ·{" "}
                    <span className="text-slate-500">반대 {r.miss_count}회</span>
                  </span>
                ) : (
                  <span className="text-slate-400">
                    중립/미감지 위주 (방향 신호 없음)
                  </span>
                )}
                {onFocusTechIdOnChart && (
                  <button
                    type="button"
                    onClick={() => onFocusTechIdOnChart(r.id)}
                    className="text-[11px] font-semibold text-rose-600 hover:underline inline-flex items-center gap-1"
                  >
                    <LineChart className="w-3 h-3" />
                    {isFocused ? "표시 중" : "차트 보기"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
              <th className="py-2.5 px-3">순위</th>
              <th className="py-2.5 px-3">기법명 · 카테고리</th>
              <th className="py-2.5 px-2 text-center">현재 상태</th>
              <th className="py-2.5 px-2 text-right">방향 일치 횟수</th>
              <th className="py-2.5 px-2 text-right">방향 일치율(%)</th>
              <th className="py-2.5 px-2 text-right">종합점</th>
              <th className="py-2.5 px-2 text-right">강세(60↑) {nextHorizonLabel} 평균</th>
              <th className="py-2.5 px-2 text-right">약세(45↓) {nextHorizonLabel} 평균</th>
              <th className="py-2.5 px-3 text-right">차트</th>
            </tr>
          </thead>
          <tbody>
            {visibleList.map((r, idx) => {
              const displayRank =
                sortBy === "reliability" && catFilter === "all" ? r.rank : idx + 1;
              const isFocused = focusedTechId === r.id;
              return (
                <tr
                  key={r.id}
                  className={`border-b border-slate-100 last:border-none ${
                    isFocused ? "bg-amber-50/70" : "hover:bg-slate-50"
                  }`}
                >
                  <td className="py-2.5 px-3 font-mono font-bold text-amber-700 whitespace-nowrap">
                    {rankMedal(displayRank)}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-slate-900">{r.name}</div>
                    <div className="text-[10px] text-slate-500">
                      {r.category.replace(/^\d+\.\s*/, "")}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-center">
                    <span
                      className={`inline-block text-[10px] px-2 py-0.5 rounded-full border font-medium whitespace-nowrap ${
                        r.current_status === "bullish"
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : r.current_status === "bearish"
                            ? "bg-sky-50 text-sky-700 border-sky-200"
                            : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      {r.current_score !== null && r.current_score !== undefined
                        ? `${r.current_score.toFixed(0)}점 · ${r.current_signal_label}`
                        : "미감지"}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono whitespace-nowrap">
                    {r.total_judged > 0 ? (
                      <span>
                        <strong className="text-emerald-700">{r.hit_count}</strong> /{" "}
                        {r.total_judged}회
                        <span className="text-[10px] text-slate-400 ml-1">
                          ({r.miss_count}틀림)
                        </span>
                      </span>
                    ) : (
                      <span className="text-slate-400">신호 없음</span>
                    )}
                  </td>
                  <td
                    className={`py-2.5 px-2 text-right font-mono font-extrabold ${
                      r.total_judged === 0
                        ? "text-slate-400"
                        : r.hit_rate >= 60
                          ? "text-emerald-700"
                          : r.hit_rate <= 45
                            ? "text-sky-700"
                            : "text-amber-700"
                    }`}
                  >
                    {r.total_judged > 0 ? `${r.hit_rate.toFixed(1)}%` : "-"}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono font-semibold text-slate-700">
                    {r.total_judged > 0 ? r.reliability_score.toFixed(1) : "-"}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono">
                    {r.avg_bull_return !== null && r.avg_bull_return !== undefined ? (
                      <span
                        className={
                          r.avg_bull_return >= 0 ? "text-rose-600" : "text-sky-600"
                        }
                      >
                        {r.avg_bull_return > 0 ? "+" : ""}
                        {r.avg_bull_return.toFixed(2)}%
                        <span className="text-[10px] text-slate-400 ml-1">
                          ({r.bullish_total})
                        </span>
                      </span>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono">
                    {r.avg_bear_return !== null && r.avg_bear_return !== undefined ? (
                      <span
                        className={
                          r.avg_bear_return < 0 ? "text-sky-600" : "text-rose-600"
                        }
                      >
                        {r.avg_bear_return > 0 ? "+" : ""}
                        {r.avg_bear_return.toFixed(2)}%
                        <span className="text-[10px] text-slate-400 ml-1">
                          ({r.bearish_total})
                        </span>
                      </span>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    {onFocusTechIdOnChart && (
                      <button
                        type="button"
                        onClick={() => onFocusTechIdOnChart(r.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition whitespace-nowrap ${
                          isFocused
                            ? "bg-rose-500 text-white border-rose-500"
                            : "bg-white text-slate-700 border-slate-200 hover:border-amber-400 hover:text-amber-700"
                        }`}
                      >
                        <LineChart className="w-3 h-3" />
                        {isFocused ? "표시 중" : "보기"}
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {sortedList.length > 15 && (
        <button
          type="button"
          onClick={() => setExpandedAll((v) => !v)}
          className="w-full py-2.5 rounded-xl text-xs font-bold bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 flex items-center justify-center gap-1.5 transition"
        >
          {expandedAll ? (
            <>
              <ChevronUp className="w-4 h-4" />
              상위 15위까지만 접기
            </>
          ) : (
            <>
              <ChevronDown className="w-4 h-4" />
              1위~{sortedList.length}위 전체 모두 펼치기 ({sortedList.length - 15}종 더보기)
            </>
          )}
        </button>
      )}
    </section>
  );
}
