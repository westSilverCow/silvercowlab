"use client";

import { useEffect, useState } from "react";
import {
  Trophy,
  RefreshCw,
  ArrowUpRight,
  Clock,
  Crown,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import MascotLoader from "@/components/MascotLoader";
import {
  IS_STATIC_MODE,
  fetchAutoBatchStatus,
  fetchLeaderboard,
  fetchMarketScanStatus,
  fetchTodayHighlights,
  triggerMarketScan,
  type AutoBatchStatus,
  type LeaderboardResponse,
  type MarketScanStatusResponse,
  type TechniqueResult,
  type TodayHighlightsResponse,
} from "@/lib/api";

interface LeaderboardViewProps {
  techniquesCatalog: TechniqueResult[];
  highlights?: TodayHighlightsResponse | null;
  onSelectStock: (code: string, focusTechId?: string, stockName?: string) => void;
}

export default function LeaderboardView({
  techniquesCatalog,
  highlights: externalHighlights,
  onSelectStock,
}: LeaderboardViewProps) {
  const [selectedTechId, setSelectedTechId] = useState("struct_dow");
  const [scanStatus, setScanStatus] = useState<MarketScanStatusResponse | null>(
    null
  );
  const [leaderboard, setLeaderboard] = useState<LeaderboardResponse | null>(
    null
  );
  const [batchStatus, setBatchStatus] = useState<AutoBatchStatus | null>(null);
  const [localHighlights, setLocalHighlights] =
    useState<TodayHighlightsResponse | null>(null);
  const [staticTechList, setStaticTechList] = useState<
    { id: string; name: string; category: string }[]
  >([]);
  const [scanning, setScanning] = useState(false);

  const highlights = externalHighlights || localHighlights;

  useEffect(() => {
    if (!externalHighlights) {
      fetchTodayHighlights()
        .then((res) => setLocalHighlights(res))
        .catch(() => {});
    }
  }, [externalHighlights]);

  useEffect(() => {
    if (IS_STATIC_MODE && techniquesCatalog.length === 0) {
      fetch("/data/leaderboard_meta.json")
        .then((r) => (r.ok ? r.json() : null))
        .then((m) => {
          if (m?.techniques) setStaticTechList(m.techniques);
        })
        .catch(() => {});
    }
  }, [techniquesCatalog.length]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showMobileNotice, setShowMobileNotice] = useState(false);
  const [showAllOverallMobile, setShowAllOverallMobile] = useState(false);

  const loadStatusAndBoard = async (techId: string) => {
    setLoading(true);
    setError(null);
    try {
      const [st, bs] = await Promise.all([
        fetchMarketScanStatus(),
        fetchAutoBatchStatus().catch(() => null),
      ]);
      setScanStatus(st);
      if (bs) setBatchStatus(bs);
      if (st.ready) {
        const lb = await fetchLeaderboard(techId, 100);
        setLeaderboard(lb);
      } else {
        setLeaderboard(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "불러오기 실패");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatusAndBoard(selectedTechId);
  }, [selectedTechId]);

  const handleRunScan = async () => {
    setScanning(true);
    setError(null);
    try {
      const st = await triggerMarketScan();
      setScanStatus(st);
      const lb = await fetchLeaderboard(selectedTechId, 100);
      setLeaderboard(lb);
    } catch (err) {
      setError(err instanceof Error ? err.message : "시장 스캔에 실패했습니다.");
    } finally {
      setScanning(false);
    }
  };

  const effectiveCatalog =
    techniquesCatalog.length > 0 ? techniquesCatalog : staticTechList;

  const grouped = effectiveCatalog.reduce<
    Record<string, { id: string; name: string; category: string }[]>
  >((acc, t) => {
    acc[t.category] = acc[t.category] || [];
    acc[t.category].push(t);
    return acc;
  }, {});

  return (
    <div className="space-y-5">
      {/* Top Control Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div className="space-y-1 min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500 shrink-0" />
            <span>기법별 국내주식 Top 100</span>
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            코스피·코스닥 대표 200종목을 50종 공식으로 채점해 오늘 점수가 높은 순서대로 정리했습니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {scanStatus && (
            <div className="text-xs text-slate-600 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl">
              {scanStatus.ready
                ? `자동 집계 완료: ${scanStatus.universe_count}종목 (${scanStatus.updated_at})`
                : "평일 오후 4시 15분 자동 집계 대기 중"}
            </div>
          )}
        </div>
      </section>

      {/* Mobile Collapsed Notice Toggle */}
      <div className="md:hidden space-y-2">
        <button
          type="button"
          onClick={() => setShowMobileNotice((prev) => !prev)}
          className="w-full flex items-center justify-between gap-2 bg-emerald-50/80 border border-emerald-200 rounded-xl px-3 py-2 text-[11px] text-emerald-900 text-left"
        >
          <span className="flex items-center gap-1.5 font-semibold truncate">
            <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            매일 16:15 자동 갱신 · 공부용 순위 안내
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
              ⚖️ <strong>주린이 필수 면책 안내:</strong> 이 랭킹은 &lsquo;사야 할 추천 종목&rsquo;이 아니라, 공개된 차트 가격으로 계산한 <strong>현재 지표 점수(0~100점) 높은 순 정렬</strong>입니다. 점수가 높다고 반드시 오르는 것은 아니며 모든 투자 판단과 책임은 이용자 본인에게 있습니다.
            </div>
            <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl px-3 py-2 text-[11px] text-emerald-900 leading-relaxed space-y-1">
              <div>
                <strong>장 마감 자동 배치 안내:</strong> 평일 장 마감 후(오후 4시 15분) 자동 배치가 실행되어 전종목 순위·기준선이 자동으로 업데이트됩니다.
              </div>
              {batchStatus && (
                <div className="text-[10px] text-emerald-800 font-mono">
                  다음 배치: {batchStatus.next_run_at}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Desktop Notice Banners */}
      <div className="hidden md:block space-y-2">
        <div className="bg-amber-50/80 border border-amber-200 rounded-2xl px-4 py-2 text-[11px] text-amber-900 leading-relaxed">
          ⚖️ <strong>주린이 필수 면책 안내:</strong> 이 랭킹은 &lsquo;사야 할 추천 종목&rsquo;이 아니라, 공개된 차트 가격으로 계산한 <strong>현재 지표 점수(0~100점) 높은 순 정렬</strong>입니다. 점수가 높다고 반드시 오르는 것은 아니며 모든 투자 판단과 책임은 이용자 본인에게 있습니다.
        </div>
        <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl px-4 py-2.5 flex flex-row items-center justify-between gap-1.5 text-xs">
          <div className="flex items-center gap-2 text-emerald-900 font-medium">
            <Clock className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <strong>장 마감 자동 배치 안내:</strong> 평일 장 마감 후(오후 4시 15분) 자동 배치가 실행되어 전종목 순위·기준선이 자동으로 업데이트됩니다.
            </span>
          </div>
          {batchStatus && (
            <span className="text-[11px] text-emerald-800 font-mono shrink-0">
              다음 배치: {batchStatus.next_run_at}
            </span>
          )}
        </div>
      </div>

      {/* Overall TOP 10 Today's Ranking */}
      {highlights && highlights.top_overall_stocks.length > 0 && (
        <section className="bg-gradient-to-br from-amber-50/90 via-white to-rose-50/50 border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                <Crown className="w-5 h-5 text-amber-500 shrink-0" />
                <span>
                  오늘의 종합순위 TOP{" "}
                  {Math.min(10, highlights.top_overall_stocks.length)}
                </span>
                <span className="text-[10px] font-bold text-amber-800 bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-full">
                  50개 알고리즘 합산
                </span>
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                오늘 종합 점수가 가장 높은 상위 10개 종목입니다. 누르면 3초 성적표로 이동합니다.
              </p>
            </div>
            {highlights.updated_at && (
              <span className="text-[11px] font-mono text-slate-500 bg-white border border-amber-200 px-2.5 py-1 rounded-lg">
                기준: {highlights.updated_at}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {highlights.top_overall_stocks.slice(0, 10).map((item, idx) => (
              <button
                key={item.code}
                type="button"
                onClick={() => onSelectStock(item.code, undefined, item.name)}
                className={`${
                  !showAllOverallMobile && idx >= 5 ? "hidden md:flex" : "flex"
                } items-center justify-between gap-2.5 sm:gap-3 bg-white hover:bg-amber-50/70 border border-slate-200 hover:border-amber-400 rounded-xl px-3 sm:px-3.5 py-2 sm:py-2.5 text-left transition shadow-2xs min-w-0`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`text-xs font-extrabold font-mono px-2 py-0.5 rounded-lg shrink-0 ${
                      item.rank <= 3
                        ? "bg-amber-100 text-amber-800 border border-amber-300"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {item.rank === 1
                      ? "🥇 1위"
                      : item.rank === 2
                        ? "🥈 2위"
                        : item.rank === 3
                          ? "🥉 3위"
                          : `${item.rank}위`}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                      {item.name}{" "}
                      <span className="text-[10px] font-mono font-normal text-slate-500">
                        {item.code} · {item.market}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {Math.round(item.close).toLocaleString("ko-KR")}원
                      {item.best_tech_name
                        ? ` · 최고 기법 ${item.best_tech_name} (${item.best_tech_rate?.toFixed(0)}%)`
                        : ""}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0 flex items-center gap-1.5">
                  <span className="text-sm font-extrabold font-mono text-rose-600">
                    {item.overall_score.toFixed(1)}점
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-amber-600" />
                </div>
              </button>
            ))}
          </div>

          {highlights.top_overall_stocks.length > 5 && (
            <button
              type="button"
              onClick={() => setShowAllOverallMobile((prev) => !prev)}
              className="md:hidden w-full py-2 rounded-xl bg-white border border-amber-200 text-xs font-bold text-amber-800 hover:bg-amber-50 flex items-center justify-center gap-1 transition"
            >
              {showAllOverallMobile ? (
                <>
                  6~10위 접기 <ChevronUp className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  6~10위 더 보기 ({Math.min(10, highlights.top_overall_stocks.length)}종목 전체){" "}
                  <ChevronDown className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          )}
        </section>
      )}

      {/* Technique Selector & Results */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <label
            htmlFor="tech-select"
            className="text-sm font-bold text-slate-800 shrink-0"
          >
            차트 분석 기법 선택
          </label>
          <select
            id="tech-select"
            value={selectedTechId}
            onChange={(e) => setSelectedTechId(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-amber-500 w-full sm:w-auto sm:min-w-[280px]"
          >
            {Object.entries(grouped).map(([cat, items]) => (
              <optgroup key={cat} label={cat}>
                {items.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {error}
          </div>
        )}

        {(loading || scanning) && (
          <MascotLoader
            message={
              scanning
                ? "실버카우가 국내 200종목을 50종 기법으로 스캔 중이에요!"
                : "실버카우가 선택한 기법의 Top 100 순위를 정리 중이에요!"
            }
            subMessage="코스피·코스닥 주요 종목들의 점수를 정렬하고 있습니다."
          />
        )}

        {!loading && !scanning && !scanStatus?.ready && (
          <div className="py-12 text-center space-y-2 bg-slate-50 rounded-xl border border-slate-200 px-4">
            <p className="text-sm text-slate-700 font-semibold">
              오늘의 랭킹 데이터를 자동 배치로 준비 중입니다.
            </p>
            <p className="text-xs text-slate-500">
              매일 평일 장 마감 후(오후 4시 15분) 자동으로 업데이트됩니다!
            </p>
          </div>
        )}

        {!loading && leaderboard && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-slate-500">
              <span>
                <strong className="text-amber-700">{leaderboard.technique_name}</strong>{" "}
                기준 상위 랭킹
              </span>
              <span>
                스캔 {leaderboard.universe_count}종목 중 {leaderboard.matched_count}종목 (최대 100위)
              </span>
            </div>

            {/* Mobile Card List */}
            <div className="space-y-2.5 md:hidden">
              {leaderboard.entries.map((entry) => (
                <div
                  key={entry.code}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-extrabold font-mono text-amber-700 bg-amber-100 px-2 py-0.5 rounded-lg">
                        {entry.rank}위
                      </span>
                      <div>
                        <div className="font-bold text-sm text-slate-900">
                          {entry.name}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {entry.code} · {entry.market} · {Math.round(entry.close).toLocaleString("ko-KR")}원
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-base font-extrabold font-mono text-rose-600">
                        {entry.technique_score.toFixed(0)}점
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        종합 {entry.overall_score.toFixed(0)}점
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {entry.summary_easy}
                  </p>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                      {entry.signal_label}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectStock(entry.code, undefined, entry.name)}
                      className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-500 text-white"
                    >
                      판독 보기
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-3">순위</th>
                    <th className="py-2.5 px-2">종목명</th>
                    <th className="py-2.5 px-2 text-right">현재가</th>
                    <th className="py-2.5 px-2 text-right">선택 기법 점수</th>
                    <th className="py-2.5 px-2 text-right">종합 점수</th>
                    <th className="py-2.5 px-2">상태</th>
                    <th className="py-2.5 px-2">한 줄 이유</th>
                    <th className="py-2.5 pl-2 text-right">바로가기</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.entries.map((entry) => (
                    <tr
                      key={entry.code}
                      className="border-b border-slate-100 hover:bg-slate-50"
                    >
                      <td className="py-2.5 pr-3 font-mono font-bold text-amber-700">
                        {entry.rank}위
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="font-semibold text-slate-900">
                          {entry.name}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {entry.code} · {entry.market}
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-slate-700">
                        {Math.round(entry.close).toLocaleString("ko-KR")}원
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono font-bold text-rose-600">
                        {entry.technique_score.toFixed(1)}점
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-slate-600">
                        {entry.overall_score.toFixed(1)}점
                      </td>
                      <td className="py-2.5 px-2">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 whitespace-nowrap">
                          {entry.signal_label}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-slate-600 max-w-xs truncate">
                        {entry.summary_easy}
                      </td>
                      <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectStock(entry.code, undefined, entry.name)}
                          className="inline-flex items-center gap-0.5 px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-semibold transition"
                        >
                          판독 보기
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {leaderboard.entries.length === 0 && (
              <div className="py-8 text-center text-slate-500 text-xs">
                이번 스캔에서 해당 패턴이 출현한 종목이 없습니다.
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
