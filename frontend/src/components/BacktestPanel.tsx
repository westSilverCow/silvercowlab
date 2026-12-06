"use client";

import { useState } from "react";
import { History, TrendingUp, ShieldCheck, CalendarClock, Target } from "lucide-react";
import type {
  BacktestBucketStats,
  BacktestReportResponse,
  DirectionMatch,
  ScoreHistoryPoint,
  TradingStyle,
} from "@/lib/api";
import ScoreHistoryChart from "@/components/ScoreHistoryChart";
import InfoTip from "@/components/InfoTip";
import MascotLoader from "@/components/MascotLoader";

function scoreAtStyle(pt: ScoreHistoryPoint, style: TradingStyle): number {
  if (style === "scalp") return pt.scalp_score;
  if (style === "swing") return pt.swing_score;
  if (style === "long") return pt.long_score;
  return pt.overall_score;
}

function formatNextMoveText(pct: number): string {
  if (pct > 0) return `+${pct.toFixed(2)}% 상승`;
  if (pct < 0) return `${pct.toFixed(2)}% 하락`;
  return "0.00% 보합";
}

function MatchBadge({ match }: { match?: DirectionMatch | null }) {
  if (match === "hit") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 whitespace-nowrap">
        ⭕ 방향 일치
      </span>
    );
  }
  if (match === "miss") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-700 border border-slate-300 whitespace-nowrap">
        ❌ 반대 변동
      </span>
    );
  }
  if (match === "neutral") {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-500 border border-slate-200 whitespace-nowrap">
        ➖ 중립(제외)
      </span>
    );
  }
  return null;
}

interface BacktestPanelProps {
  backtest: BacktestReportResponse | null;
  loading: boolean;
}

function BucketSection({
  buckets,
  timeframe,
}: {
  buckets: BacktestBucketStats[];
  timeframe: string;
}) {
  const h1 = timeframe === "D" ? "5일" : timeframe === "W" ? "2주" : "1달";
  const h2 = timeframe === "D" ? "20일" : timeframe === "W" ? "8주" : "3달";
  const h3 = timeframe === "D" ? "60일" : timeframe === "W" ? "24주" : "6달";

  return (
    <>
      {/* Mobile-friendly Card View */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:hidden">
        {buckets.map((b) => (
          <div
            key={b.bucket_label}
            className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900">
                {b.bucket_label}
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                과거 표본 {b.sample_count.toLocaleString("ko-KR")}건
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-white rounded-lg p-2 border border-slate-200/70">
                <div className="text-slate-500">{h2} 뒤 오른 비율</div>
                <div
                  className={`font-mono font-bold text-sm mt-0.5 ${
                    b.win_rate_20 >= 58
                      ? "text-rose-600"
                      : b.win_rate_20 <= 45 && b.sample_count > 0
                        ? "text-sky-600"
                        : "text-amber-700"
                  }`}
                >
                  {b.sample_count > 0 ? `${b.win_rate_20.toFixed(1)}%` : "-"}
                </div>
              </div>
              <div className="bg-white rounded-lg p-2 border border-slate-200/70">
                <div className="text-slate-500">{h2} 뒤 평균 변화</div>
                <div
                  className={`font-mono font-bold text-sm mt-0.5 ${
                    b.avg_return_20 >= 0 ? "text-rose-600" : "text-sky-600"
                  }`}
                >
                  {b.sample_count > 0
                    ? `${b.avg_return_20 > 0 ? "+" : ""}${b.avg_return_20.toFixed(2)}%`
                    : "-"}
                </div>
              </div>
              <div className="bg-white rounded-lg p-2 border border-slate-200/70">
                <div className="text-slate-500">
                  {h1} / {h3} 오른 비율
                </div>
                <div className="font-mono font-semibold text-slate-700 mt-0.5">
                  {b.sample_count > 0
                    ? `${b.win_rate_5.toFixed(0)}% / ${b.win_rate_60.toFixed(0)}%`
                    : "-"}
                </div>
              </div>
              <div className="bg-white rounded-lg p-2 border border-slate-200/70">
                <div className="text-slate-500">{h2} 중 최대하락</div>
                <div className="font-mono font-semibold text-sky-700 mt-0.5">
                  {b.sample_count > 0 ? `${b.avg_mdd_20.toFixed(2)}%` : "-"}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="py-2.5 pr-3">지수 구간</th>
              <th className="py-2.5 px-2 text-right">과거 횟수</th>
              <th className="py-2.5 px-2 text-right">{h1} 뒤 오른 비율</th>
              <th className="py-2.5 px-2 text-right">{h2} 뒤 오른 비율</th>
              <th className="py-2.5 px-2 text-right">{h2} 뒤 평균 변화</th>
              <th className="py-2.5 px-2 text-right">{h3} 뒤 오른 비율</th>
              <th className="py-2.5 pl-2 text-right">{h2} 중 최대하락폭</th>
            </tr>
          </thead>
          <tbody>
            {buckets.map((b) => (
              <tr
                key={b.bucket_label}
                className="border-b border-slate-100 last:border-none hover:bg-slate-50"
              >
                <td className="py-2.5 pr-3 font-semibold text-slate-800">
                  {b.bucket_label}
                </td>
                <td className="py-2.5 px-2 text-right font-mono text-slate-600">
                  {b.sample_count.toLocaleString("ko-KR")}건
                </td>
                <td className="py-2.5 px-2 text-right font-mono text-slate-700">
                  {b.sample_count > 0 ? `${b.win_rate_5.toFixed(1)}%` : "-"}
                </td>
                <td
                  className={`py-2.5 px-2 text-right font-mono font-bold ${
                    b.win_rate_20 >= 58
                      ? "text-rose-600"
                      : b.win_rate_20 <= 45 && b.sample_count > 0
                        ? "text-sky-600"
                        : "text-amber-700"
                  }`}
                >
                  {b.sample_count > 0 ? `${b.win_rate_20.toFixed(1)}%` : "-"}
                </td>
                <td
                  className={`py-2.5 px-2 text-right font-mono ${
                    b.avg_return_20 >= 0 ? "text-rose-600" : "text-sky-600"
                  }`}
                >
                  {b.sample_count > 0
                    ? `${b.avg_return_20 > 0 ? "+" : ""}${b.avg_return_20.toFixed(2)}%`
                    : "-"}
                </td>
                <td className="py-2.5 px-2 text-right font-mono text-slate-700">
                  {b.sample_count > 0 ? `${b.win_rate_60.toFixed(1)}%` : "-"}
                </td>
                <td className="py-2.5 pl-2 text-right font-mono text-sky-700">
                  {b.sample_count > 0 ? `${b.avg_mdd_20.toFixed(2)}%` : "-"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function BacktestPanel({
  backtest,
  loading,
}: BacktestPanelProps) {
  const [historyFilter, setHistoryFilter] = useState<
    "all" | "hit" | "miss" | "high" | "low"
  >("all");
  const [showAllHistory, setShowAllHistory] = useState(false);

  if (loading && !backtest) {
    return (
      <MascotLoader
        message="실버카우가 과거 10년 차트 기록과 통계를 정리 중이에요!"
        subMessage="과거 날짜별 점수와 그 다음 주 실제 주가 변동을 비교하고 있습니다."
      />
    );
  }

  if (!backtest) return null;

  const details = backtest.checkpoint_details ?? [];
  const acc = backtest.accuracy_summary;
  const nextHorizonLabel =
    backtest.timeframe === "M" ? "그 다음 달" : "그 다음 주";

  const pastPointsWithOutcome = [...backtest.score_history]
    .filter(
      (pt) =>
        pt.next_week_return_pct !== null &&
        pt.next_week_return_pct !== undefined
    )
    .reverse();

  const filteredPastPoints = pastPointsWithOutcome.filter((pt) => {
    const s = scoreAtStyle(pt, backtest.style);
    if (historyFilter === "hit") return pt.direction_match === "hit";
    if (historyFilter === "miss") return pt.direction_match === "miss";
    if (historyFilter === "high") return s >= 60;
    if (historyFilter === "low") return s < 45;
    return true;
  });

  const visiblePastPoints = showAllHistory
    ? filteredPastPoints
    : filteredPastPoints.slice(0, 8);

  const avgNextPct =
    filteredPastPoints.length > 0
      ? filteredPastPoints.reduce(
          (acc, p) => acc + (p.next_week_return_pct ?? 0),
          0
        ) / filteredPastPoints.length
      : null;
  const upNextRate =
    filteredPastPoints.length > 0
      ? (filteredPastPoints.filter((p) => (p.next_week_return_pct ?? 0) > 0)
          .length /
          filteredPastPoints.length) *
        100
      : null;

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-5 shadow-xs relative">
      {loading && (
        <div className="flex items-center justify-center sm:justify-start">
          <MascotLoader
            variant="inline"
            message="실버카우가 과거 통계 기록을 새로 정리 중이에요..."
          />
        </div>
      )}
      <div className="space-y-1">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <History className="w-4 h-4 text-amber-600" />
          과거 점수 기록 &amp; 다음 주 실제 움직임 통계
          <InfoTip
            title="과거 점수 통계는 어떻게 보나요?"
            content="미래를 맞히는 점수가 아니라, 과거 날짜들에서 점수가 높았던 날(60점↑) 또는 낮았던 날(45점↓) 이후 다음 주 실제 주가가 같은 방향으로 움직였는지 세어본 기록이에요. 예: 10번 중 7번 같았다면 70%로 표시됩니다."
          />
        </h3>
        <p className="text-xs text-slate-600">{backtest.score_trend_summary}</p>
      </div>

      {/* Beginner-friendly Historical Alignment Summary */}
      {acc && (
        <div
          className={`border rounded-2xl p-4 space-y-3 ${
            acc.hit_rate >= 55
              ? "bg-gradient-to-br from-emerald-50/70 via-white to-amber-50/60 border-emerald-200"
              : acc.hit_rate >= 45
                ? "bg-gradient-to-br from-slate-50 via-white to-amber-50/40 border-slate-200"
                : "bg-gradient-to-br from-sky-50/70 via-white to-slate-50 border-sky-200"
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={
                  acc.hit_rate >= 55
                    ? "/silvercow-bullish.jpg"
                    : acc.hit_rate >= 45
                      ? "/silvercow-neutral.jpg"
                      : "/silvercow-bearish.jpg"
                }
                alt={
                  acc.hit_rate >= 55
                    ? "일치율 양호 밝은 실버카우"
                    : acc.hit_rate >= 45
                      ? "무난한 표정의 실버카우"
                      : "일치율 낮음 걱정 실버카우"
                }
                className={`w-11 h-11 rounded-full object-cover object-top bg-white p-0.5 ring-2 shrink-0 ${
                  acc.hit_rate >= 55
                    ? "ring-emerald-300"
                    : acc.hit_rate >= 45
                      ? "ring-slate-300"
                      : "ring-sky-300"
                }`}
              />
              <div className="space-y-1 min-w-0">
                <div className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-emerald-600 shrink-0" />
                  {backtest.name} 과거 점수-주가 방향 일치율 (참고용)
                </div>
                <div className="text-base sm:text-lg font-extrabold text-slate-900">
                {acc.total_judged > 0 ? (
                  <>
                    총 <span className="font-mono text-slate-900">{acc.total_judged}회</span>{" "}
                    비중 구간 중{" "}
                    <span className="font-mono text-emerald-700">방향 일치 {acc.hit_count}회</span>{" "}
                    ·{" "}
                    <span className="font-mono text-slate-600">반대 변동 {acc.miss_count}회</span>
                  </>
                ) : (
                  "방향성 지표(60점↑ 또는 45점↓) 표본이 부족해요"
                )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-mono font-extrabold text-base shadow-xs">
                일치율 {acc.hit_rate.toFixed(1)}%
              </span>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white border border-emerald-200 text-emerald-800">
                {acc.verdict_label}
              </span>
            </div>
          </div>

          {acc.total_judged > 0 && (
            <div className="space-y-1">
              <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden flex">
                <div
                  className="bg-emerald-500 h-full transition-all"
                  style={{ width: `${acc.hit_rate}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-semibold text-slate-500">
                <span className="text-emerald-700">
                  ⭕ 방향 일치 {acc.hit_count}회 ({acc.hit_rate.toFixed(1)}%)
                </span>
                <span>
                  ❌ 반대 변동 {acc.miss_count}회 ({(100 - acc.hit_rate).toFixed(1)}%)
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="bg-white border border-rose-200/80 rounded-xl p-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-700">
                📈 <strong className="text-rose-700">60점 이상(오름 우세)</strong>이었을 때 {nextHorizonLabel} 오른 비율
              </span>
              <span className="font-mono font-bold text-rose-700 shrink-0">
                {acc.bullish_total > 0
                  ? `${acc.bullish_total}회 중 ${acc.bullish_hit}회 (${acc.bullish_rate.toFixed(1)}%)`
                  : "표본 없음"}
              </span>
            </div>
            <div className="bg-white border border-sky-200/80 rounded-xl p-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-700">
                📉 <strong className="text-sky-700">45점 미만(내림 우세)</strong>이었을 때 {nextHorizonLabel} 내린 비율
              </span>
              <span className="font-mono font-bold text-sky-700 shrink-0">
                {acc.bearish_total > 0
                  ? `${acc.bearish_total}회 중 ${acc.bearish_hit}회 (${acc.bearish_rate.toFixed(1)}%)`
                  : "표본 없음"}
              </span>
            </div>
          </div>

          <div className="bg-white/80 border border-slate-200/80 rounded-xl px-3 py-2 text-[11px] text-slate-600 leading-relaxed space-y-1">
            <div>
              💡 <strong className="text-slate-800">쉽게 이해하기 (집계 기준):</strong> {acc.rule_text} (애매한 45~59점 중립 {acc.neutral_count}건은 제외)
            </div>
            <div className="text-slate-500">
              ⚠️ <strong className="text-slate-700">주린이 필수 유의사항(속임수 한계):</strong> 주가가 제자리에서 오르내리는 횡보장이나 뉴스 급변 시에는 어제 좋은 신호가 오늘 나쁜 신호로 바뀌는 &lsquo;속임수 신호&rsquo;가 자주 나옵니다. 과거 일치율은 학습·통계 참고용일 뿐 미래 주가 수익을 절대 보장하지 않습니다.
            </div>
          </div>
        </div>
      )}

      {/* 5-Checkpoint Timeline: Clean stacked/2-col grid on mobile, 5-col grid on desktop */}
      {details.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-3">
          {details.map((cp) => {
            const isNow = cp.label === "현재";
            const delta = cp.delta_from_prev;
            return (
              <div
                key={cp.label}
                className={`min-w-0 rounded-xl p-3 border space-y-2 ${
                  isNow
                    ? "bg-amber-50 border-amber-300"
                    : "bg-slate-50 border-slate-200"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <div>
                    <div className="text-[11px] font-bold text-amber-700">
                      {cp.label}
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      {cp.date || "-"}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-extrabold font-mono text-slate-900">
                      {cp.score !== null && cp.score !== undefined
                        ? `${cp.score.toFixed(0)}점`
                        : "-"}
                    </div>
                    {delta !== null && delta !== undefined && (
                      <div
                        className={`text-[10px] font-mono font-bold ${
                          delta >= 0 ? "text-rose-600" : "text-sky-600"
                        }`}
                      >
                        {delta > 0 ? `+${delta.toFixed(1)} ▲` : `${delta.toFixed(1)} ▼`}
                      </div>
                    )}
                  </div>
                </div>

                <p className="text-[11px] text-slate-700 leading-snug">
                  {cp.summary_easy}
                </p>

                {cp.next_week_return_pct !== null &&
                cp.next_week_return_pct !== undefined ? (
                  <div className="space-y-1.5">
                    <div
                      className={`rounded-lg px-2 py-1.5 text-[11px] font-bold flex items-center justify-between gap-1 border ${
                        cp.next_week_return_pct > 0
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : cp.next_week_return_pct < 0
                            ? "bg-sky-50 text-sky-700 border-sky-200"
                            : "bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      <span className="font-medium text-[10px]">
                        {nextHorizonLabel}
                        {cp.next_week_date
                          ? ` (${cp.next_week_date.slice(5)})`
                          : ""}
                      </span>
                      <span className="font-mono">
                        {formatNextMoveText(cp.next_week_return_pct)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-1 text-[10px] text-slate-500">
                      <span>당시 방향 판정</span>
                      <MatchBadge match={cp.direction_match} />
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg px-2 py-1 text-[10px] text-slate-500 bg-white/70 border border-amber-200/70">
                    {nextHorizonLabel} 변동 집계 전 (현재)
                  </div>
                )}

                {cp.reasons.length > 0 && (
                  <ul className="space-y-1 pt-1 border-t border-slate-200/80 text-[10px] text-slate-600">
                    {cp.reasons.map((r, i) => (
                      <li key={i} className="leading-snug">
                        • {r}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Score History Area Chart */}
      <ScoreHistoryChart
        history={backtest.score_history}
        style={backtest.style}
        timeframe={backtest.timeframe}
      />

      {/* Past Score -> Next-Week Outcome Explorer */}
      {pastPointsWithOutcome.length > 0 && (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4 text-amber-600" />
                과거 점수별 {nextHorizonLabel} 실제 주가 등락 기록
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                과거 해당 날짜의 점수 이후 실제로 {nextHorizonLabel}에 몇 % 오르거나 내렸는지 확인할 수 있어요.
              </p>
            </div>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  { key: "all", label: "전체" },
                  { key: "hit", label: `⭕ 방향 일치 (${acc?.hit_count ?? 0})` },
                  { key: "miss", label: `❌ 반대 변동 (${acc?.miss_count ?? 0})` },
                  { key: "high", label: "60점↑ 강세" },
                  { key: "low", label: "45점↓ 약세" },
                ] as const
              ).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => {
                    setHistoryFilter(f.key);
                    setShowAllHistory(false);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[11px] border transition ${
                    historyFilter === f.key
                      ? "bg-amber-500 text-white border-amber-500 font-bold"
                      : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredPastPoints.length > 0 ? (
            <>
              <div className="flex flex-wrap items-center gap-3 text-[11px] bg-white border border-slate-200/80 rounded-xl px-3 py-2">
                <span className="text-slate-600">
                  조건 해당 과거 시점{" "}
                  <strong className="text-slate-900 font-mono">
                    {filteredPastPoints.length}건
                  </strong>
                </span>
                {upNextRate !== null && (
                  <span className="text-slate-600">
                    {nextHorizonLabel} 상승 빈도{" "}
                    <strong className="text-amber-700 font-mono">
                      {upNextRate.toFixed(1)}%
                    </strong>
                  </span>
                )}
                {avgNextPct !== null && (
                  <span className="text-slate-600">
                    {nextHorizonLabel} 평균 변동{" "}
                    <strong
                      className={`font-mono ${
                        avgNextPct >= 0 ? "text-rose-600" : "text-sky-600"
                      }`}
                    >
                      {formatNextMoveText(avgNextPct)}
                    </strong>
                  </span>
                )}
              </div>

              {/* Mobile card list */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 md:hidden">
                {visiblePastPoints.map((pt) => {
                  const s = scoreAtStyle(pt, backtest.style);
                  const pct = pt.next_week_return_pct ?? 0;
                  return (
                    <div
                      key={pt.time}
                      className="bg-white border border-slate-200 rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-mono font-semibold text-slate-800 flex items-center gap-1.5 flex-wrap">
                          <span>{pt.time}</span>
                          <span className="text-amber-700 font-bold">
                            ({s.toFixed(0)}점)
                          </span>
                          <MatchBadge match={pt.direction_match} />
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                          {pt.close.toLocaleString("ko-KR")}원 →{" "}
                          {pt.next_week_close
                            ? `${pt.next_week_close.toLocaleString("ko-KR")}원`
                            : "-"}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-1 rounded-lg font-mono font-bold text-[11px] shrink-0 ${
                          pct > 0
                            ? "bg-rose-50 text-rose-700"
                            : pct < 0
                              ? "bg-sky-50 text-sky-700"
                              : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {formatNextMoveText(pct)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto bg-white border border-slate-200 rounded-xl">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 bg-slate-50/70">
                      <th className="py-2 px-3">기준 날짜</th>
                      <th className="py-2 px-3 text-right">당시 점수</th>
                      <th className="py-2 px-3 text-right">당시 종가</th>
                      <th className="py-2 px-3 text-right">
                        {nextHorizonLabel} 날짜·종가
                      </th>
                      <th className="py-2 px-3 text-right">
                        {nextHorizonLabel} 실제 등락
                      </th>
                      <th className="py-2 px-3 text-center">실제 결과</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visiblePastPoints.map((pt) => {
                      const s = scoreAtStyle(pt, backtest.style);
                      const pct = pt.next_week_return_pct ?? 0;
                      return (
                        <tr
                          key={pt.time}
                          className="border-b border-slate-100 last:border-none hover:bg-slate-50/80"
                        >
                          <td className="py-2 px-3 font-mono text-slate-700">
                            {pt.time}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-amber-700">
                            {s.toFixed(1)}점
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-slate-700">
                            {pt.close.toLocaleString("ko-KR")}원
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-slate-500">
                            {pt.next_week_date ? `${pt.next_week_date} · ` : ""}
                            {pt.next_week_close
                              ? `${pt.next_week_close.toLocaleString("ko-KR")}원`
                              : "-"}
                          </td>
                          <td
                            className={`py-2 px-3 text-right font-mono font-bold ${
                              pct > 0
                                ? "text-rose-600"
                                : pct < 0
                                  ? "text-sky-600"
                                  : "text-slate-600"
                            }`}
                          >
                            {formatNextMoveText(pct)}
                          </td>
                          <td className="py-2 px-3 text-center">
                            <MatchBadge match={pt.direction_match} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {filteredPastPoints.length > 8 && (
                <button
                  type="button"
                  onClick={() => setShowAllHistory((v) => !v)}
                  className="text-xs font-semibold text-amber-700 hover:text-amber-800 underline"
                >
                  {showAllHistory
                    ? "최근 8건만 접기 ▲"
                    : `전체 ${filteredPastPoints.length}건 과거 기록 펼쳐보기 ▼`}
                </button>
              )}
            </>
          ) : (
            <div className="text-xs text-slate-500 py-2">
              선택한 점수 구간에 해당하는 과거 시점이 없습니다.
            </div>
          )}
        </div>
      )}

      {/* Current Bucket Insight + Trend Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        <div className="lg:col-span-1 bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2">
          <div className="text-xs font-bold text-amber-800 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-amber-600" />
            과거 동일 구간 통계 요약 (참고용)
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">
            {backtest.current_bucket_insight}
          </p>
        </div>

        {backtest.stock_trend_stats.map((ts) => (
          <div
            key={ts.label}
            className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between"
          >
            <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-rose-500" />
              {ts.label}
            </div>
            <div className="flex items-baseline justify-between mt-3">
              <div>
                <div className="text-[11px] text-slate-500">20봉 뒤 올랐던 비율</div>
                <div className="text-2xl font-extrabold font-mono text-amber-700">
                  {ts.sample_count > 0 ? `${ts.win_rate_20.toFixed(1)}%` : "-"}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-500">
                  그 뒤 평균 가격 변화 (표본 {ts.sample_count}건)
                </div>
                <div
                  className={`text-sm font-bold font-mono ${
                    ts.avg_return_20 >= 0 ? "text-rose-600" : "text-sky-600"
                  }`}
                >
                  {ts.sample_count > 0
                    ? `${ts.avg_return_20 > 0 ? "+" : ""}${ts.avg_return_20.toFixed(2)}%`
                    : "-"}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Stock Historical Bucket Stats (Market baseline removed per beginner UX) */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h4 className="text-xs sm:text-sm font-bold text-slate-900">
            📊 {backtest.name} 점수대별 과거 10년 성적표 (20봉=약 한 달)
          </h4>
          <span className="text-[11px] text-slate-500">
            과거에 이 종목이 각 점수 구간이었을 때 며칠 뒤 실제로 얼마나 올랐는지 정리한 통계예요.
          </span>
        </div>

        <BucketSection
          buckets={backtest.stock_buckets}
          timeframe={backtest.timeframe}
        />
      </div>
    </section>
  );
}
