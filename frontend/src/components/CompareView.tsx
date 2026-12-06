"use client";

import { useEffect, useState } from "react";
import { Layers, Trash2, ArrowUpRight } from "lucide-react";
import MascotLoader from "@/components/MascotLoader";
import {
  compareStocks,
  type CompareResponse,
  type StockInfo,
  type Timeframe,
  type TradingStyle,
} from "@/lib/api";
import { getMascotForScore } from "@/lib/mascot";

interface CompareViewProps {
  compareList: StockInfo[];
  timeframe: Timeframe;
  style: TradingStyle;
  onRemoveStock: (code: string) => void;
  onSelectStock: (code: string) => void;
}

export default function CompareView({
  compareList,
  timeframe,
  style,
  onRemoveStock,
  onSelectStock,
}: CompareViewProps) {
  const [data, setData] = useState<CompareResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (compareList.length === 0) {
      setData(null);
      return;
    }
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await compareStocks(
          compareList.map((s) => s.code),
          timeframe,
          style
        );
        if (active) setData(res);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "비교 데이터 로딩 실패");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [compareList, timeframe, style]);

  if (compareList.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 text-center space-y-3 shadow-xs">
        <Layers className="w-8 h-8 text-amber-500 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900">비교함에 담긴 종목이 없어요</h2>
        <p className="text-xs text-slate-600">
          종목 분석 화면이나 기법별 Top 100 순위에서{" "}
          <strong className="text-amber-700">&lsquo;+ 비교함에 담기&rsquo;</strong>를 눌러 최대 5종목을 한눈에 비교해 보세요!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2.5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Layers className="w-5 h-5 text-amber-500" />
              다중 종목 나란히 비교 ({compareList.length}/5)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              기간별 차트 점수, 한 달 전 대비 점수 변화, 과거 비슷한 점수였을 때 한 달(20거래일) 뒤 올랐던 비율을 나란히 비교합니다.
            </p>
          </div>
        </div>
        <div className="bg-amber-50/80 border border-amber-200 rounded-xl px-3 py-2 text-[11px] text-amber-900">
          ⚖️ <strong>면책 안내:</strong> 본 비교 표는 두 종목 이상의 차트 모양과 과거 통계를 나란히 공부하기 위한 자료이며, 특정 종목 매수·매도 추천이 아닙니다.
        </div>
      </section>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {error}
        </div>
      )}

      {loading && (
        <MascotLoader
          message="실버카우가 비교함 종목들을 나란히 채점 중이에요!"
          subMessage="각 종목의 50종 지수와 과거 통계를 비교하고 있습니다."
        />
      )}

      {!loading && data && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {data.items.map((item) => {
            const d4 = item.score_delta_4w;
            const mascot = getMascotForScore(item.overall_score);
            return (
              <div
                key={item.stock.code}
                className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 flex flex-col justify-between shadow-xs"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-11 h-11 rounded-full bg-white p-0.5 ring-2 ${mascot.ringClass} overflow-hidden shrink-0`}
                      >
                        <img
                          src={mascot.src}
                          alt={mascot.alt}
                          className="w-full h-full object-cover object-top rounded-full"
                        />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-base font-bold text-slate-900">
                            {item.stock.name}
                          </h3>
                          <span className="text-[11px] text-slate-400 font-mono">
                            {item.stock.code}
                          </span>
                        </div>
                        <div className="text-sm font-mono font-bold text-slate-700">
                          {Math.round(item.latest_close).toLocaleString("ko-KR")}원
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-2xl font-extrabold font-mono text-amber-600">
                        {item.overall_score.toFixed(1)}점
                      </div>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${mascot.badgeClass}`}
                      >
                        {item.regime_tag}
                      </span>
                    </div>
                  </div>

                  {/* Style Pills */}
                  <div className="grid grid-cols-4 gap-1.5 text-center">
                    {[
                      ["종합", item.style_scores.overall],
                      ["단기", item.style_scores.scalp],
                      ["중기", item.style_scores.swing],
                      ["장기", item.style_scores.long],
                    ].map(([lbl, val]) => (
                      <div
                        key={String(lbl)}
                        className="bg-slate-50 rounded-lg py-1.5 border border-slate-200"
                      >
                        <div className="text-[10px] text-slate-500">{lbl}</div>
                        <div className="text-xs font-bold font-mono text-slate-800">
                          {Number(val).toFixed(0)}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* 4W Score Trend & Backtest Stat */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5">
                      <div className="text-[10px] text-slate-500">
                        한 달 전 대비 점수 변화
                      </div>
                      <div
                        className={`font-mono font-bold mt-0.5 ${
                          (d4 ?? 0) >= 0 ? "text-rose-600" : "text-sky-600"
                        }`}
                      >
                        {d4 !== null && d4 !== undefined
                          ? `${d4 > 0 ? "+" : ""}${d4.toFixed(1)}점`
                          : "-"}
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5">
                      <div className="text-[10px] text-slate-500">
                        과거 한 달 뒤 오른 비율 (표본 {item.sample_count}건)
                      </div>
                      <div className="font-mono font-bold text-amber-700 mt-0.5">
                        {item.sample_count > 0 && item.win_rate_20 !== null
                          ? `${item.win_rate_20?.toFixed(1)}% (${
                              (item.avg_return_20 ?? 0) > 0 ? "+" : ""
                            }${item.avg_return_20?.toFixed(1)}%)`
                          : "표본 부족"}
                      </div>
                    </div>
                  </div>

                  {/* 7 Category Breakdown */}
                  <div className="space-y-1.5 pt-1">
                    {item.categories.map((cat) => (
                      <div
                        key={cat.key}
                        className="flex items-center justify-between text-[11px]"
                      >
                        <span className="text-slate-500 truncate pr-2">
                          {cat.name.replace(/^\d+\.\s*/, "")}
                        </span>
                        <span className="font-mono font-semibold text-slate-800 shrink-0">
                          {cat.score !== null ? `${cat.score.toFixed(0)}점` : "미감지"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectStock(item.stock.code)}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-semibold bg-amber-500 text-white hover:bg-amber-600 transition"
                  >
                    상세 차트 보기
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveStock(item.stock.code)}
                    className="p-2 rounded-xl bg-slate-100 text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition"
                    title="비교함에서 제거"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
