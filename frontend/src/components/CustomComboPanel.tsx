"use client";

import { useState } from "react";
import { Sliders, Play, CheckSquare, Square } from "lucide-react";
import MascotLoader from "@/components/MascotLoader";
import ScoreHistoryChart from "@/components/ScoreHistoryChart";
import {
  runCustomAnalysis,
  type CustomAnalyzeResponse,
  type TechniqueResult,
  type Timeframe,
} from "@/lib/api";

interface CustomComboPanelProps {
  ticker: string;
  timeframe: Timeframe;
  allTechniques: TechniqueResult[];
  defaultOpen?: boolean;
}

export default function CustomComboPanel({
  ticker,
  timeframe,
  allTechniques,
  defaultOpen = false,
}: CustomComboPanelProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [selectedIds, setSelectedIds] = useState<string[]>([
    "struct_dow",
    "struct_volume_profile",
    "trend_ichimoku",
    "mom_rsi",
    "vol_bollinger",
    "vol_obv",
  ]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CustomAnalyzeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const toggleId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleRun = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await runCustomAnalysis(ticker, timeframe, selectedIds, 10);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "계산에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const grouped = allTechniques.reduce<Record<string, TechniqueResult[]>>(
    (acc, t) => {
      acc[t.category] = acc[t.category] || [];
      acc[t.category].push(t);
      return acc;
    },
    {}
  );

  const toggleCategory = (items: TechniqueResult[]) => {
    const ids = items.map((t) => t.id);
    const allSelected = ids.every((id) => selectedIds.includes(id));
    setSelectedIds((prev) => {
      if (allSelected) {
        return prev.filter((id) => !ids.includes(id));
      }
      const next = new Set(prev);
      ids.forEach((id) => next.add(id));
      return Array.from(next);
    });
  };

  const bullishIds = allTechniques
    .filter((t) => t.status === "bullish")
    .map((t) => t.id);
  const bearishIds = allTechniques
    .filter((t) => t.status === "bearish")
    .map((t) => t.id);
  const activeIds = allTechniques
    .filter((t) => t.status !== "na")
    .map((t) => t.id);

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-amber-600" />
            나만의 커스텀 기법 조합기
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            예) &lsquo;이동평균선 + RSI + 거래량&rsquo;처럼 내가 아는 기법만 3~6개 골라 평균 점수와 과거 10년 통계를 직접 계산해 보세요!
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-50 border border-amber-200 hover:border-amber-400 text-amber-800 transition self-start sm:self-auto"
        >
          {open ? "조합기 접기 ▲" : `기법 선택하기 (${selectedIds.length}개 선택됨) ▼`}
        </button>
      </div>

      {open && (
        <div className="space-y-4 pt-3 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedIds(allTechniques.map((t) => t.id))}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-300 text-amber-800 font-semibold hover:bg-amber-100"
              >
                전체 선택 ({allTechniques.length})
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-600 hover:bg-slate-200 font-medium"
              >
                전체 해제
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds(activeIds)}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200"
              >
                활성 기법만 ({activeIds.length})
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds(bullishIds)}
                disabled={bullishIds.length === 0}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100 disabled:opacity-40"
              >
                긍정(강세)만 ({bullishIds.length})
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds(bearishIds)}
                disabled={bearishIds.length === 0}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 hover:bg-sky-100 disabled:opacity-40"
              >
                부정(약세)만 ({bearishIds.length})
              </button>
              <button
                type="button"
                onClick={() =>
                  setSelectedIds([
                    "struct_dow",
                    "struct_volume_profile",
                    "trend_ichimoku",
                    "mom_rsi",
                    "vol_bollinger",
                    "vol_obv",
                  ])
                }
                className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200"
              >
                입문자 기본 6선
              </button>
              <button
                type="button"
                onClick={() =>
                  setSelectedIds([
                    "rev_inv_head_shoulders",
                    "rev_double_bottom",
                    "cont_cup_handle",
                    "candle_hammer_shooting",
                    "candle_engulfing",
                    "mom_divergence",
                  ])
                }
                className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200"
              >
                바닥 반전 6선
              </button>
            </div>

            <button
              type="button"
              disabled={loading || selectedIds.length === 0}
              onClick={handleRun}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-50 transition shadow-xs"
            >
              {loading ? (
                <img
                  src="/silvercow-mascot.jpg"
                  alt="계산 중"
                  className="w-4 h-4 rounded-full object-cover object-top animate-mascot-bob"
                />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              {loading ? "실버카우가 계산 중..." : "내 조합 강도 지수 계산"}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-80 overflow-y-auto pr-1">
            {Object.entries(grouped).map(([catName, items]) => {
              const catSelectedCount = items.filter((t) =>
                selectedIds.includes(t.id)
              ).length;
              const allCatSelected =
                items.length > 0 && catSelectedCount === items.length;
              return (
                <div
                  key={catName}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold text-amber-700 truncate">
                      {catName}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCategory(items)}
                      className={`text-[10px] px-2 py-0.5 rounded-full border shrink-0 transition ${
                        allCatSelected
                          ? "bg-amber-500 text-white border-amber-500 font-bold"
                          : "bg-white text-slate-600 border-slate-300 hover:border-amber-400"
                      }`}
                    >
                      {allCatSelected
                        ? `해제 (${catSelectedCount}/${items.length})`
                        : `부분선택 (${catSelectedCount}/${items.length})`}
                    </button>
                  </div>
                  <div className="space-y-1">
                    {items.map((t) => {
                      const checked = selectedIds.includes(t.id);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => toggleId(t.id)}
                          className={`w-full text-left flex items-center gap-2 text-[11px] px-2 py-1 rounded-lg transition ${
                            checked
                              ? "bg-amber-100 text-amber-900 font-medium"
                              : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                          }`}
                        >
                          {checked ? (
                            <CheckSquare className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          ) : (
                            <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                          <span className="truncate">{t.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          {loading && (
            <MascotLoader
              message="실버카우가 나만의 기법 조합을 채점 중이에요!"
              subMessage="선택하신 기법들로 10년 과거 기록과 사후 방향 일치 통계를 계산하고 있어요."
            />
          )}

          {!loading && result && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs text-slate-500">
                    선택 {result.selected_count}종 중 활성 {result.active_count}종 반영
                  </span>
                  <div className="text-2xl font-extrabold font-mono text-amber-700">
                    내 조합 지수: {result.custom_score.toFixed(1)}점
                  </div>
                </div>
                <p className="text-xs text-slate-700 max-w-xl">
                  {result.easy_summary}
                </p>
              </div>
              <p className="text-xs text-amber-900 bg-white border border-amber-200/80 rounded-lg p-2.5">
                📊 {result.current_bucket_insight}
              </p>
              {result.accuracy_summary && result.accuracy_summary.total_judged > 0 && (
                <div className="bg-white border border-emerald-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-bold text-emerald-800">
                      📊 내 조합 과거 방향 일치율:{" "}
                    </span>
                    <span className="font-extrabold text-slate-900">
                      총 {result.accuracy_summary.total_judged}회 중{" "}
                      <span className="text-emerald-700">
                        방향 일치 {result.accuracy_summary.hit_count}회
                      </span>{" "}
                      · 반대 변동 {result.accuracy_summary.miss_count}회
                    </span>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {result.accuracy_summary.rule_text} (교육·통계 참고용)
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-mono font-bold shrink-0">
                    방향 일치율 {result.accuracy_summary.hit_rate.toFixed(1)}%
                  </span>
                </div>
              )}
              {result.score_history.length > 0 && (
                <div className="pt-1">
                  <ScoreHistoryChart
                    history={result.score_history}
                    style="overall"
                    timeframe={timeframe}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
