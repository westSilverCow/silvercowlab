"use client";

import {
  Award,
  CheckCircle2,
  Sparkles,
} from "lucide-react";
import type {
  AnalysisReportResponse,
  BacktestReportResponse,
  StockInfo,
  Timeframe,
  TodayHighlightsResponse,
  TradingStyle,
} from "@/lib/api";
import { getMascotForScore } from "@/lib/mascot";

interface QuickVerdictCardProps {
  stock: StockInfo;
  latestClose?: number | null;
  analysis: AnalysisReportResponse | null;
  backtest: BacktestReportResponse | null;
  highlights: TodayHighlightsResponse | null;
  loading: boolean;
  backtestLoading: boolean;
  timeframe: Timeframe;
  onTimeframeChange: (tf: Timeframe) => void;
  style: TradingStyle;
  onStyleChange: (st: TradingStyle) => void;
  onFocusTechAndOpenDetails: (techId: string) => void;
}

const STYLE_LABELS: { key: TradingStyle; label: string }[] = [
  { key: "overall", label: "종합" },
  { key: "scalp", label: "단기" },
  { key: "swing", label: "중기" },
  { key: "long", label: "장기" },
];

const TIMEFRAME_LABELS: { key: Timeframe; label: string }[] = [
  { key: "D", label: "일봉" },
  { key: "W", label: "주봉" },
  { key: "M", label: "월봉" },
];

export default function QuickVerdictCard({
  stock,
  latestClose,
  analysis,
  backtest,
  highlights,
  loading,
  backtestLoading,
  timeframe,
  onTimeframeChange,
  style,
  onStyleChange,
  onFocusTechAndOpenDetails,
}: QuickVerdictCardProps) {
  const score = analysis?.overall_score ?? 50;
  const mood = getMascotForScore(score);
  const acc = backtest?.accuracy_summary;
  const topTechs = (backtest?.technique_rankings ?? []).slice(0, 3);

  const curBucket = backtest?.stock_buckets?.find(
    (b) => score >= b.min_score && score < b.max_score
  );
  const overallRankHit = highlights?.top_overall_stocks?.find(
    (h) => h.code === stock.code
  );
  const bestHitHighlight = highlights?.top_hit_stocks?.find(
    (h) => h.code === stock.code
  );

  const scoreToneClass =
    score >= 70
      ? "text-rose-600"
      : score >= 55
        ? "text-amber-600"
        : score >= 42
          ? "text-slate-700"
          : "text-sky-600";

  return (
    <section className="bg-white border-2 border-amber-200 rounded-3xl p-4 sm:p-6 shadow-sm space-y-4">
      {/* Top Stock Identity + Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-start sm:items-center gap-3">
          <div
            className={`w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-white p-0.5 ring-2 ${mood.ringClass} shadow-xs overflow-hidden shrink-0`}
          >
            <img
              src={mood.src}
              alt={mood.alt}
              className="w-full h-full object-cover object-top rounded-full"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between sm:justify-start gap-2 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight truncate">
                {stock.name}
              </h2>
              {latestClose !== null && latestClose !== undefined && latestClose > 0 && (
                <span className="text-lg sm:text-xl font-extrabold font-mono text-slate-900 shrink-0 sm:order-3">
                  {Math.round(latestClose).toLocaleString("ko-KR")}원
                </span>
              )}
              <span className="hidden sm:inline-block text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md sm:order-2">
                {stock.code} · {stock.market}
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap mt-1">
              <span className="sm:hidden text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                {stock.code} · {stock.market}
              </span>
              {overallRankHit && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200">
                  🏆 오늘 종합 {overallRankHit.rank}위
                </span>
              )}
              {bestHitHighlight && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  🎯 일치율 TOP {bestHitHighlight.rank}위
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              {analysis?.easy_headline ||
                "50개 차트 알고리즘의 현재 점수와 과거 방향 일치율 성적표를 불러오는 중입니다..."}
            </p>
          </div>
        </div>

        {/* Timeframe + Style */}
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-2 shrink-0">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
            {STYLE_LABELS.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => onStyleChange(s.key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                  style === s.key
                    ? "bg-amber-500 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
            {TIMEFRAME_LABELS.map((tf) => (
              <button
                key={tf.key}
                type="button"
                onClick={() => onTimeframeChange(tf.key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                  timeframe === tf.key
                    ? "bg-rose-500 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3-Second Instant Scorecard Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3.5">
        {/* Card 1: Current Algorithm Score */}
        <div className={`rounded-2xl p-3 sm:p-4 border ${mood.cardClass} space-y-1.5 sm:space-y-2 min-w-0`}>
          <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs">
            <span className="font-bold text-slate-700 flex items-center gap-1 truncate">
              <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span className="sm:hidden">오늘 점수</span>
              <span className="hidden sm:inline">오늘의 알고리즘 종합 점수</span>
            </span>
            <span className={`hidden sm:inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${mood.badgeClass}`}>
              {mood.moodLabel}
            </span>
          </div>
          {loading && !analysis ? (
            <div className="h-9 w-24 bg-white/70 rounded-lg animate-pulse" />
          ) : (
            <div className="flex items-baseline gap-1 sm:gap-2 flex-wrap">
              <span className={`text-2xl sm:text-4xl font-extrabold font-mono ${scoreToneClass}`}>
                {score.toFixed(1)}
              </span>
              <span className="text-[11px] sm:text-sm text-slate-500 font-semibold">/ 100점</span>
              <span className="hidden sm:inline-block ml-auto text-xs font-bold text-slate-700 bg-white/80 px-2 py-0.5 rounded-lg border border-slate-200">
                {analysis?.regime_tag || "집계 중"}
              </span>
            </div>
          )}
          <div className="sm:hidden">
            <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${mood.badgeClass}`}>
              {mood.moodLabel}
            </span>
          </div>
          <p className="text-[10px] sm:text-[11px] text-slate-600 leading-snug">
            70점↑ 긍정 다수 · 45점↓ 주의 다수
          </p>
        </div>

        {/* Card 2: Past Score-Price Direction Match Rate */}
        <div className="rounded-2xl p-3 sm:p-4 border border-emerald-200 bg-gradient-to-br from-emerald-50/80 via-white to-emerald-50/40 space-y-1.5 sm:space-y-2 min-w-0">
          <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs">
            <span className="font-bold text-emerald-900 flex items-center gap-1 truncate">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="sm:hidden">방향 일치율</span>
              <span className="hidden sm:inline">과거 10년 점수-주가 방향 일치율</span>
            </span>
            {acc && acc.total_judged > 0 && (
              <span className="hidden sm:inline-block text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
                {acc.hit_count}일치 · {acc.miss_count}반대
              </span>
            )}
          </div>

          {backtestLoading && !backtest ? (
            <div className="h-9 w-24 bg-emerald-100/60 rounded-lg animate-pulse" />
          ) : acc && acc.total_judged > 0 ? (
            <div className="space-y-1">
              <div className="flex items-baseline gap-1 sm:gap-2 flex-wrap">
                <span className="text-2xl sm:text-4xl font-extrabold font-mono text-emerald-700">
                  {acc.hit_rate.toFixed(1)}%
                </span>
                <span className="text-[10px] sm:text-xs text-slate-600 font-medium">
                  ({acc.total_judged}회 중 {acc.hit_count}회)
                </span>
              </div>
              <div className="sm:hidden">
                <span className="inline-block text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {acc.hit_count}일치 · {acc.miss_count}반대
                </span>
              </div>
              <div className="text-[10px] sm:text-[11px] text-emerald-900/90 font-medium leading-snug">
                점수 높으면(60↑) 주가 상승 · 낮으면(45↓) 주가 하락했던 과거 확률
              </div>
              <div className="text-[10px] sm:text-[11px] text-slate-700 flex flex-wrap gap-x-2.5 gap-y-0.5">
                <span>
                  점수 60↑ 주가 상승{" "}
                  <strong className="font-mono text-rose-600">
                    {acc.bullish_total > 0 ? `${acc.bullish_rate.toFixed(0)}%` : "-"}
                  </strong>
                </span>
                {curBucket && curBucket.sample_count > 0 && (
                  <span>
                    현 구간 한달뒤 주가 상승{" "}
                    <strong className="font-mono text-amber-700">
                      {curBucket.win_rate_20.toFixed(0)}%
                    </strong>
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="text-[11px] sm:text-xs text-slate-600 py-1.5">
              {backtest?.current_bucket_insight ||
                "명확한 방향 신호 과거 표본이 적습니다."}
            </div>
          )}
        </div>

        {/* Card 3: Best Matching Algorithms Top 3 */}
        <div className="col-span-2 md:col-span-1 rounded-2xl p-3 sm:p-4 border border-slate-200 bg-slate-50/80 space-y-2 min-w-0">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-800 flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              과거 방향 잘 맞은 기법 Top 3
            </span>
            <span className="text-[10px] text-slate-500 shrink-0">클릭 시 차트 보기</span>
          </div>

          {backtestLoading && !backtest ? (
            <div className="space-y-1.5">
              <div className="h-5 bg-slate-200 rounded animate-pulse" />
              <div className="h-5 bg-slate-200 rounded animate-pulse" />
            </div>
          ) : topTechs.length > 0 ? (
            <div className="space-y-1.5">
              {topTechs.map((t, i) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onFocusTechAndOpenDetails(t.id)}
                  className="w-full text-left flex items-center justify-between gap-2 bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-300 rounded-lg px-2.5 py-1.5 sm:py-1 text-[11px] transition"
                >
                  <span className="font-semibold text-slate-800 truncate">
                    {i === 0 ? "🥇" : i === 1 ? "🥈" : "🥉"} {t.name}
                  </span>
                  <span className="font-mono font-bold text-emerald-700 shrink-0">
                    {t.total_judged > 0
                      ? `${t.hit_rate.toFixed(0)}% (${t.hit_count}/${t.total_judged})`
                      : "-"}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-[11px] text-slate-600 py-1.5">
              거래일 데이터가 부족(신규 상장 등 40거래일 미만)하거나 배치 집계 대기 중인 종목은 상세 기법 순위가 아직 제공되지 않습니다.
            </div>
          )}
        </div>
      </div>

      {/* Bottom Legal Banner + Curious Accordion Hint */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100">
        <p className="text-[11px] text-slate-500 leading-relaxed">
          ⚖️ <strong>판독기 안내:</strong> 위 점수와 확률은 <strong>점수가 높을 때 주가가 오르고 낮을 때 내렸던 과거 기록 통계</strong>일 뿐이며, 매수·매도 추천(리딩)이나 미래 수익 보장이 아닙니다.
        </p>
        <span className="text-[11px] font-bold text-amber-700 shrink-0">
          👇 아래에서 궁금한 항목을 하나씩 눌러 펼쳐보세요!
        </span>
      </div>
    </section>
  );
}
