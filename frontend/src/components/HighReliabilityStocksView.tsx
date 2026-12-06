"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Award,
  RefreshCw,
  ArrowUpRight,
  Play,
  Clock,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  X,
} from "lucide-react";
import {
  IS_STATIC_MODE,
  fetchAutoBatchStatus,
  fetchFullMarketScanStatus,
  fetchWellFittingStocks,
  startFullMarketScan,
  type AutoBatchStatus,
  type MarketCode,
  type MarketScanJobStatus,
  type WellFittingStocksResponse,
} from "@/lib/api";
import { getMascotForScore } from "@/lib/mascot";
import InfoTip from "@/components/InfoTip";
import MascotLoader from "@/components/MascotLoader";

interface HighReliabilityStocksViewProps {
  onSelectStock: (code: string, focusTechId?: string, stockName?: string) => void;
}

const MARKET_META: Record<MarketCode, { label: string; short: string }> = {
  KOSPI: { label: "코스피 전종목 (KOSPI)", short: "코스피" },
  KOSDAQ: { label: "코스닥 전종목 (KOSDAQ)", short: "코스닥" },
};

function rankMedal(rank: number): string {
  if (rank === 1) return "🥇 1위";
  if (rank === 2) return "🥈 2위";
  if (rank === 3) return "🥉 3위";
  return `${rank}위`;
}

export default function HighReliabilityStocksView({
  onSelectStock,
}: HighReliabilityStocksViewProps) {
  const [market, setMarket] = useState<MarketCode>("KOSPI");
  const [selectedTechId, setSelectedTechId] = useState<string>("");
  const [sortBy, setSortBy] = useState<"hits" | "rate" | "reliability">("hits");
  const [signalFilter, setSignalFilter] = useState<
    "all" | "bullish" | "bearish"
  >("all");
  const [excludeNa, setExcludeNa] = useState<boolean>(false);
  const [data, setData] = useState<WellFittingStocksResponse | null>(null);
  const [jobStatus, setJobStatus] = useState<MarketScanJobStatus | null>(null);
  const [batchStatus, setBatchStatus] = useState<AutoBatchStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showMobileNotice, setShowMobileNotice] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const loadMarketView = async (targetMarket: MarketCode) => {
    setLoading(true);
    setError(null);
    try {
      const [res, st, bs] = await Promise.all([
        fetchWellFittingStocks({
          market: targetMarket,
          techniqueId: selectedTechId || null,
          sortBy,
          signalFilter,
          excludeNa,
          limit: 100,
        }),
        fetchFullMarketScanStatus(targetMarket),
        fetchAutoBatchStatus().catch(() => null),
      ]);
      setData(res);
      if (!selectedTechId && res.technique_id) {
        setSelectedTechId(res.technique_id);
      }
      setJobStatus(st);
      if (bs) setBatchStatus(bs);
    } catch (err) {
      setError(err instanceof Error ? err.message : "불러오기 실패");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMarketView(market);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [market, selectedTechId, sortBy, signalFilter, excludeNa]);

  useEffect(() => {
    if (jobStatus?.status !== "running") return;
    const timer = setInterval(async () => {
      try {
        const st = await fetchFullMarketScanStatus(market);
        setJobStatus(st);
        if (st.status === "done") {
          const res = await fetchWellFittingStocks({
            market,
            techniqueId: selectedTechId || null,
            sortBy,
            signalFilter,
            excludeNa,
            limit: 100,
          });
          setData(res);
        } else if (st.status === "error" && st.error) {
          setError(st.error);
        }
      } catch {
        // Ignore transient polling error
      }
    }, 1200);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobStatus?.status, market, selectedTechId, sortBy, signalFilter, excludeNa]);

  const handleStartScan = async () => {
    setError(null);
    try {
      const st = await startFullMarketScan(market);
      setJobStatus(st);
    } catch (err) {
      setError(err instanceof Error ? err.message : "전종목 스캔 시작 실패");
    }
  };

  const groupedCatalog = useMemo(() => {
    if (!data?.techniques_catalog) return {};
    return data.techniques_catalog.reduce<
      Record<string, typeof data.techniques_catalog>
    >((acc, t) => {
      acc[t.category] = acc[t.category] || [];
      acc[t.category].push(t);
      return acc;
    }, {});
  }, [data?.techniques_catalog]);

  const isScanning = jobStatus?.status === "running";
  const pctDone =
    jobStatus && jobStatus.total > 0
      ? Math.min(100, Math.round((jobStatus.processed / jobStatus.total) * 100))
      : 0;
  const mLabel = MARKET_META[market];
  const activeTechId = selectedTechId || data?.technique_id || "";

  return (
    <div className="space-y-5">
      {/* Header + Market Switch */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-1.5">
              <Award className="w-5 h-5 text-amber-500 shrink-0" />
              <span>과거 패턴 일치율 Top 100 ({mLabel.short})</span>
              <InfoTip
                title="과거 패턴 일치율 순위란?"
                content="예) '일치 11회 / 15회 (73%)'는 최근 2년 동안 이 기법이 60점↑ 또는 45점↓ 신호를 보였던 15번 중 11번 다음 주 실제 주가 방향과 같았다는 과거 기록이에요. 지금 사라는 추천이나 미래 예측이 아닙니다!"
              />
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              기법을 고르면 {mLabel.short} 전종목 중{" "}
              <strong className="text-amber-700">과거 주가 방향과 가장 자주 같았던 기업</strong>을 1위~100위까지 보여드려요.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {data?.ready && (
              <span className="text-xs text-slate-600 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl">
                {data.universe_count.toLocaleString("ko-KR")} /{" "}
                {(data.total_listed || data.universe_count).toLocaleString("ko-KR")}종목 자동 집계 ({data.updated_at})
              </span>
            )}
          </div>
        </div>

        {/* Mobile Collapsed Info Toggle */}
        <div className="md:hidden space-y-2">
          <button
            type="button"
            onClick={() => setShowMobileNotice((prev) => !prev)}
            className="w-full flex items-center justify-between gap-2 bg-emerald-50/80 border border-emerald-200 rounded-xl px-3 py-2 text-[11px] text-emerald-900 text-left"
          >
            <span className="flex items-center gap-1.5 font-semibold truncate">
              <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              매일 16:15 자동 갱신 · 공부용 통계 안내
            </span>
            <span className="inline-flex items-center gap-0.5 font-bold text-emerald-700 shrink-0">
              {showMobileNotice ? "접기" : "자세히"}
              {showMobileNotice ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </span>
          </button>

          {showMobileNotice && (
            <div className="space-y-2">
              <div className="bg-amber-50/80 border border-amber-200 rounded-xl px-3 py-2 text-[11px] text-amber-900 leading-relaxed">
                ⚖️ <strong>주린이 필수 면책 안내:</strong> 여기에 나오는 &lsquo;1위~100위&rsquo;는 매수 추천 순위가 아니라, <strong>과거 2년 차트 데이터에서 지표와 주가 방향이 같았던 횟수</strong>를 단순 집계한 공부용 통계입니다. 과거 비율이 미래 수익을 보장하지 않으며 모든 투자 판단과 책임은 본인에게 있습니다.
              </div>
              <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl px-3 py-2 text-[11px] text-emerald-900 leading-relaxed space-y-1">
                <div>
                  <strong>장 마감 자동 배치 안내:</strong> 매일 평일 장 마감 후(오후 4시 15분) 서버에서 자동 배치가 돌아 코스피·코스닥 전종목 시세와 기업별 과거 일치 횟수가 자동 갱신됩니다.
                </div>
                {batchStatus && (
                  <div className="text-[10px] text-emerald-800 font-mono">
                    {batchStatus.running
                      ? `실행 중: ${batchStatus.current_step || "배치 작업"}`
                      : `다음 배치: ${batchStatus.next_run_at}`}
                    {batchStatus.last_batch_at
                      ? ` · 최근 완료 ${batchStatus.last_batch_at}`
                      : ""}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Desktop Auto Post-Close Batch Schedule Banner + Legal Notice */}
        <div className="hidden md:block space-y-2">
          <div className="bg-amber-50/80 border border-amber-200 rounded-xl px-3.5 py-2 text-[11px] text-amber-900 leading-relaxed">
            ⚖️ <strong>주린이 필수 면책 안내:</strong> 여기에 나오는 &lsquo;1위~100위&rsquo;는 매수 추천 순위가 아니라, <strong>과거 2년 차트 데이터에서 지표와 주가 방향이 같았던 횟수</strong>를 단순 집계한 공부용 통계입니다. 과거 비율이 미래 수익을 보장하지 않으며 모든 투자 판단과 책임은 본인에게 있습니다.
          </div>
          <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl px-3.5 py-2.5 flex flex-row items-center justify-between gap-1.5 text-xs">
            <div className="flex items-center gap-2 text-emerald-900 font-medium">
              <Clock className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>장 마감 자동 배치 안내:</strong> 매일 평일 장 마감 후(오후 4시 15분) 서버에서 자동 배치가 돌아 코스피·코스닥 전종목 시세와 기업별 과거 일치 횟수가 자동 갱신됩니다.
              </span>
            </div>
            {batchStatus && (
              <div className="text-[11px] text-emerald-800 font-mono shrink-0">
                {batchStatus.running
                  ? `실행 중: ${batchStatus.current_step || "배치 작업"}`
                  : `다음 배치: ${batchStatus.next_run_at}`}
                {batchStatus.last_batch_at
                  ? ` · 최근 완료 ${batchStatus.last_batch_at}`
                  : ""}
              </div>
            )}
          </div>
        </div>

        {/* Separate KOSPI vs KOSDAQ Tabs */}
        <div className="grid grid-cols-2 gap-1.5 sm:gap-2 p-1 rounded-2xl bg-slate-100 border border-slate-200 max-w-md">
          {(["KOSPI", "KOSDAQ"] as MarketCode[]).map((mCode) => (
            <button
              key={mCode}
              type="button"
              onClick={() => setMarket(mCode)}
              className={`py-2 px-2 sm:px-3 rounded-xl text-xs sm:text-sm font-bold transition ${
                market === mCode
                  ? "bg-white text-amber-700 shadow-xs border border-amber-300"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <span className="sm:hidden">{MARKET_META[mCode].short} 전종목</span>
              <span className="hidden sm:inline">{MARKET_META[mCode].label}</span>
            </button>
          ))}
        </div>

        {/* Live Background Scan Progress Bar */}
        {isScanning && jobStatus && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white p-0.5 ring-2 ring-amber-400 overflow-hidden shrink-0 animate-mascot-bob">
                  <img
                    src="/silvercow-mascot.jpg"
                    alt="전종목 스캔 중인 실버카우"
                    className="w-full h-full rounded-full object-cover object-top"
                  />
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-bold text-slate-900">
                    실버카우가 {mLabel.short} 전종목 × 50기법 과거 일치 횟수를 계산 중이에요! ({pctDone}%)
                  </div>
                  <div className="text-[11px] text-slate-600 font-mono">
                    진행: {jobStatus.processed.toLocaleString("ko-KR")} /{" "}
                    {jobStatus.total.toLocaleString("ko-KR")}종목 · 유효{" "}
                    {jobStatus.succeeded.toLocaleString("ko-KR")}개 · 경과{" "}
                    {jobStatus.elapsed_sec.toFixed(0)}초
                  </div>
                </div>
              </div>
              <span className="text-[11px] text-amber-800 font-medium">
                완료되면 1위~100위 기업이 자동 표시돼요 ✨
              </span>
            </div>
            <div className="h-2.5 w-full bg-white border border-amber-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 transition-all duration-300"
                style={{ width: `${Math.max(4, pctDone)}%` }}
              />
            </div>
          </div>
        )}
      </section>

      {/* Technique Picker + Company Hit Ranking */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
        {/* Technique Dropdown + Quick Chips */}
        {data && data.ready && data.techniques_catalog.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <label
                  htmlFor="well-fitting-tech-select"
                  className="text-sm font-bold text-slate-900 block"
                >
                  차트 분석 기법 선택
                </label>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                  최근 2년(최대 {data.eval_checkpoints_count}회) 동안 실제 주가 방향과 일치한 횟수가 많은 기업 순으로 정렬됩니다.
                </p>
              </div>
              <select
                id="well-fitting-tech-select"
                value={activeTechId}
                onChange={(e) => setSelectedTechId(e.target.value)}
                className="bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-amber-500 w-full md:w-auto md:min-w-[320px]"
              >
                {Object.entries(groupedCatalog).map(([cat, items]) => (
                  <optgroup key={cat} label={cat}>
                    {items.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} (최고 {t.max_hit_count}회 일치)
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            {/* Mobile Compact Filter Summary + Bottom Sheet Trigger */}
            <div className="md:hidden flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-1 min-w-0">
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-900 text-white">
                  {sortBy === "hits"
                    ? "일치 횟수순"
                    : sortBy === "rate"
                      ? "일치율순"
                      : "균형순"}
                </span>
                <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                  {signalFilter === "all"
                    ? "전체 기업"
                    : signalFilter === "bullish"
                      ? "강세 60↑"
                      : "약세 45↓"}
                </span>
                {excludeNa && (
                  <span className="px-2 py-1 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                    미감지 제외
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setFilterSheetOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 border border-amber-300 text-amber-800 hover:bg-amber-100 shrink-0 transition"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                조건 변경
              </button>
            </div>

            {/* Desktop Full Chips & Filters */}
            <div className="hidden md:block space-y-3">
              {/* Top Quick Technique Chips */}
              <div className="flex overflow-x-auto no-scrollbar gap-1.5 pb-1">
                {data.techniques_catalog.slice(0, 12).map((t) => {
                  const isSelected = activeTechId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setSelectedTechId(t.id)}
                      className={`px-3 py-1.5 rounded-full text-xs border whitespace-nowrap transition shrink-0 ${
                        isSelected
                          ? "bg-amber-500 text-white border-amber-500 font-bold shadow-2xs"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:border-amber-400"
                      }`}
                    >
                      {t.name}{" "}
                      <span
                        className={`font-mono text-[10px] ${
                          isSelected ? "text-amber-100" : "text-emerald-700 font-bold"
                        }`}
                      >
                        (최고 {t.max_hit_count}회)
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Sort & Signal Filter Row */}
              <div className="flex flex-row items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { key: "hits", label: "많이 맞춘 횟수 순 (1위~)" },
                      { key: "rate", label: "방향 일치율(%) 순" },
                      { key: "reliability", label: "종합 균형 순 (횟수+비율)" },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => setSortBy(s.key)}
                      className={`px-3 py-1.5 rounded-full text-xs border transition ${
                        sortBy === s.key
                          ? "bg-slate-900 text-white border-slate-900 font-bold"
                          : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { key: "all", label: "전체 기업" },
                      { key: "bullish", label: "현재 강세(60점↑)" },
                      { key: "bearish", label: "현재 약세(45점↓)" },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setSignalFilter(f.key)}
                      className={`px-2.5 py-1 rounded-full text-[11px] border transition ${
                        signalFilter === f.key
                          ? "bg-rose-500 text-white border-rose-500 font-bold"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] border border-slate-200 bg-white text-slate-700 cursor-pointer hover:border-amber-400">
                    <input
                      type="checkbox"
                      checked={excludeNa}
                      onChange={(e) => setExcludeNa(e.target.checked)}
                      className="accent-amber-500"
                    />
                    <span className={excludeNa ? "font-bold text-amber-700" : ""}>
                      현재 미감지 제외
                    </span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}

        {loading && (
          <MascotLoader
            message={`실버카우가 ${mLabel.short}에서 해당 기법과 과거 방향이 자주 같았던 기업을 뽑고 있어요!`}
            subMessage="과거 일치 횟수가 많은 기업 순서대로 1위~100위를 정리 중입니다."
          />
        )}

        {!loading && data && !data.ready && !isScanning && (
          <div className="py-10 px-4 text-center space-y-2 bg-slate-50 border border-slate-200 rounded-2xl">
            <div className="w-16 h-16 rounded-full bg-white p-1 ring-2 ring-amber-300 mx-auto overflow-hidden">
              <img
                src="/silvercow-mascot.jpg"
                alt="실버카우"
                className="w-full h-full object-cover object-top rounded-full"
              />
            </div>
            <div className="text-sm font-bold text-slate-900">
              {mLabel.short} 전종목 데이터를 자동 배치로 준비 중이에요!
            </div>
            <p className="text-xs text-slate-500">
              매일 평일 장 마감 후(오후 4시 15분) 자동으로 업데이트됩니다.
            </p>
          </div>
        )}

        {!loading && data && data.ready && !data.has_per_stock_perf && !isScanning && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
            <span>
              기업별 과거 일치 횟수 집계를 위해 <strong>{mLabel.short} 전종목 재스캔</strong>을 한 번 실행해 주세요.
            </span>
            <button
              type="button"
              onClick={handleStartScan}
              className="px-3 py-1.5 rounded-lg bg-amber-500 text-white font-bold"
            >
              지금 집계 시작
            </button>
          </div>
        )}

        {!loading && data && data.ready && data.has_per_stock_perf && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                <strong className="text-amber-700">{data.technique_name}</strong> 기준{" "}
                {mLabel.short} 과거 일치 횟수 순위 · 상위{" "}
                <strong className="text-slate-900 font-mono">
                  {data.entries.length}개 기업
                </strong>
              </span>
              <span className="text-[11px] text-slate-500">
                최근 2년({data.eval_checkpoints_count}개 시점) 사후 통계 · 과거 기록 기준
              </span>
            </div>

            {data.entries.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl">
                해당 조건(신호 방향 포함)에 해당하는 기업이 없습니다. &lsquo;전체 기업&rsquo;이나 다른 기법을 선택해 보세요.
              </div>
            ) : (
              <>
                {/* Mobile Card List */}
                <div className="space-y-2.5 md:hidden">
                  {data.entries.map((entry) => {
                    const mood = getMascotForScore(entry.overall_score);
                    return (
                      <div
                        key={entry.code}
                        className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-full bg-white p-0.5 ring-2 ${mood.ringClass} overflow-hidden shrink-0`}
                            >
                              <img
                                src={mood.src}
                                alt={mood.alt}
                                className="w-full h-full object-cover object-top rounded-full"
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-extrabold font-mono text-amber-800 bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-lg">
                                  {rankMedal(entry.rank)}
                                </span>
                                <h3 className="text-sm font-bold text-slate-900 truncate">
                                  {entry.name}
                                </h3>
                              </div>
                              <div className="text-[11px] text-slate-500 font-mono">
                                {entry.code} · {Math.round(entry.close).toLocaleString("ko-KR")}원
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="text-base font-extrabold font-mono text-emerald-700">
                              {entry.hit_count}회 일치
                            </div>
                            <div className="text-[11px] font-mono text-slate-600">
                              {entry.total_judged}회 중 ({entry.hit_rate.toFixed(1)}%)
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[11px] bg-white border border-slate-200/80 rounded-xl px-2.5 py-1.5">
                          <span className="text-slate-600">
                            현재 이 기법:{" "}
                            <strong className="text-slate-900 font-mono">
                              {entry.current_score !== null && entry.current_score !== undefined
                                ? `${entry.current_score.toFixed(0)}점 (${entry.current_signal_label})`
                                : "미감지"}
                            </strong>
                          </span>
                          <span className="font-mono text-slate-500">
                            반대 {entry.miss_count}회
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectStock(entry.code, data.technique_id, entry.name)}
                            className="flex-1 py-2 rounded-xl text-xs font-bold bg-amber-500 text-white hover:bg-amber-600 flex items-center justify-center gap-1"
                          >
                            차트·상세 검증 보기
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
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
                        <th className="py-2.5 px-3">기업명 (코드)</th>
                        <th className="py-2.5 px-2 text-right">현재가</th>
                        <th className="py-2.5 px-2 text-right">방향 일치 횟수</th>
                        <th className="py-2.5 px-2 text-right">방향 일치율(%)</th>
                        <th className="py-2.5 px-2 text-center">오름 / 내림 일치</th>
                        <th className="py-2.5 px-2 text-center">현재 이 기법 점수</th>
                        <th className="py-2.5 px-3 text-right">상세 보기</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.entries.map((entry) => {
                        const mood = getMascotForScore(entry.overall_score);
                        return (
                          <tr
                            key={entry.code}
                            className="border-b border-slate-100 last:border-none hover:bg-amber-50/40"
                          >
                            <td className="py-2.5 px-3 font-mono font-extrabold text-amber-700 whitespace-nowrap">
                              {rankMedal(entry.rank)}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="flex items-center gap-2">
                                <img
                                  src={mood.src}
                                  alt={mood.alt}
                                  className={`w-7 h-7 rounded-full object-cover object-top ring-1 ${mood.ringClass} shrink-0`}
                                />
                                <div>
                                  <div className="font-bold text-slate-900">{entry.name}</div>
                                  <div className="text-[10px] text-slate-500 font-mono">
                                    {entry.code} · {entry.market}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono text-slate-700">
                              {Math.round(entry.close).toLocaleString("ko-KR")}원
                            </td>
                            <td className="py-2.5 px-2 text-right font-mono whitespace-nowrap">
                              <span className="text-sm font-extrabold text-emerald-700">
                                {entry.hit_count}회 일치
                              </span>{" "}
                              <span className="text-slate-500">
                                / {entry.total_judged}회 (반대 {entry.miss_count})
                              </span>
                            </td>
                            <td
                              className={`py-2.5 px-2 text-right font-mono font-extrabold ${
                                entry.hit_rate >= 70
                                  ? "text-rose-600"
                                  : entry.hit_rate >= 55
                                    ? "text-emerald-700"
                                    : "text-amber-700"
                              }`}
                            >
                              {entry.hit_rate.toFixed(1)}%
                            </td>
                            <td className="py-2.5 px-2 text-center font-mono text-[11px] text-slate-600 whitespace-nowrap">
                              강세 {entry.bull_hit}/{entry.bull_total} · 약세{" "}
                              {entry.bear_hit}/{entry.bear_total}
                            </td>
                            <td className="py-2.5 px-2 text-center">
                              <span
                                className={`inline-block text-[10px] px-2 py-0.5 rounded-full border font-medium whitespace-nowrap ${
                                  entry.current_score != null && entry.current_score >= 60
                                    ? "bg-rose-50 text-rose-700 border-rose-200"
                                    : entry.current_score != null && entry.current_score < 45
                                      ? "bg-sky-50 text-sky-700 border-sky-200"
                                      : "bg-slate-100 text-slate-600 border-slate-200"
                                }`}
                              >
                                {entry.current_score !== null && entry.current_score !== undefined
                                  ? `${entry.current_score.toFixed(0)}점 · ${entry.current_signal_label}`
                                  : "미감지"}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => onSelectStock(entry.code, data.technique_id, entry.name)}
                                className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-500 text-white hover:bg-amber-600 whitespace-nowrap"
                              >
                                차트 분석
                                <ArrowUpRight className="w-3 h-3" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}
      </section>

      {/* Mobile Bottom Sheet for Sort, Signal & Quick Technique Filter */}
      {filterSheetOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden bg-slate-900/45 backdrop-blur-[1px] flex items-end"
          onClick={() => setFilterSheetOpen(false)}
        >
          <div
            className="w-full bg-white rounded-t-3xl p-5 space-y-4 shadow-2xl animate-sheet-up max-h-[85vh] overflow-y-auto"
            style={{ paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto" />
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                순위 조건 설정
              </h3>
              <button
                type="button"
                onClick={() => setFilterSheetOpen(false)}
                aria-label="닫기"
                className="p-1.5 rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700">정렬 기준</div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { key: "hits", label: "일치 횟수순" },
                    { key: "rate", label: "일치율 높은순" },
                    { key: "reliability", label: "균형순" },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setSortBy(s.key)}
                    className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition ${
                      sortBy === s.key
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700">현재 신호 필터</div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { key: "all", label: "전체 기업" },
                    { key: "bullish", label: "강세 60↑" },
                    { key: "bearish", label: "약세 45↓" },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setSignalFilter(f.key)}
                    className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition ${
                      signalFilter === f.key
                        ? "bg-rose-500 text-white border-rose-500"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-slate-200 bg-slate-50 cursor-pointer">
              <div>
                <div className="text-xs font-bold text-slate-900">
                  현재 미감지 기업 제외
                </div>
                <div className="text-[11px] text-slate-500">
                  지금 차트에서 신호가 잡힌 종목만 추려 봅니다.
                </div>
              </div>
              <input
                type="checkbox"
                checked={excludeNa}
                onChange={(e) => setExcludeNa(e.target.checked)}
                className="w-4 h-4 accent-amber-500 shrink-0"
              />
            </label>

            {data && data.techniques_catalog.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700">
                  인기 기법 빠른 선택
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {data.techniques_catalog.slice(0, 10).map((t) => {
                    const isSelected = activeTechId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTechId(t.id)}
                        className={`px-2.5 py-1.5 rounded-full text-[11px] border transition ${
                          isSelected
                            ? "bg-amber-500 text-white border-amber-500 font-bold"
                            : "bg-white text-slate-700 border-slate-200"
                        }`}
                      >
                        {t.name} ({t.max_hit_count}회)
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setFilterSheetOpen(false)}
              className="w-full py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-sm shadow-sm transition"
            >
              적용해서 순위 보기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
