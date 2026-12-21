import Link from "next/link";
import { BookOpen, GraduationCap, BarChart3, ArrowRight } from "lucide-react";
import type { TodayHighlightsResponse } from "@/lib/api";
import { BEGINNER_GUIDES } from "@/lib/guides";
import { TECHNIQUE_ENCYCLOPEDIA } from "@/lib/encyclopedia";

interface HomeEducationHubProps {
  highlights: TodayHighlightsResponse | null;
}

const FEATURED_GUIDE_SLUGS = [
  "what-is-technical-strength-index",
  "moving-average-golden-dead-cross",
  "moving-average-disparity-mean-reversion",
  "volume-spike-long-candles",
  "financial-metrics-per-pbr-roe-debt",
  "box-range-vs-trend-trading",
  "atr-stop-loss-position-sizing",
  "backtest-overfitting-sample-size",
];

export default function HomeEducationHub({ highlights }: HomeEducationHubProps) {
  const featuredGuides = FEATURED_GUIDE_SLUGS.map((slug) =>
    BEGINNER_GUIDES.find((g) => g.slug === slug)
  ).filter((g): g is NonNullable<typeof g> => Boolean(g));

  const categoryGroups = TECHNIQUE_ENCYCLOPEDIA.reduce<
    Record<string, typeof TECHNIQUE_ENCYCLOPEDIA>
  >((acc, item) => {
    acc[item.category] = acc[item.category] || [];
    acc[item.category].push(item);
    return acc;
  }, {});

  const topOverall = highlights?.top_overall_stocks?.slice(0, 5) || [];
  const topHit = highlights?.top_hit_stocks?.slice(0, 5) || [];
  const totalScanned =
    (highlights?.kospi_count || 0) + (highlights?.kosdaq_count || 0);

  return (
    <div className="bg-slate-50 border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 py-8 sm:py-10 space-y-8">
        {/* Daily Market Statistical Digest */}
        {highlights && (topOverall.length > 0 || topHit.length > 0) && (
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-amber-600 shrink-0" />
                  오늘의 국내 증시 50종 지표 통계 요약
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  코스피 {highlights.kospi_count.toLocaleString()}개 · 코스닥{" "}
                  {highlights.kosdaq_count.toLocaleString()}개 (총{" "}
                  {totalScanned.toLocaleString()}개) 자동 스캔 결과입니다.{" "}
                  {highlights.updated_at ? `기준: ${highlights.updated_at}` : ""}
                  {" · "}투자 추천이 아닌 과거 시세 통계 참고용입니다.
                </p>
              </div>
              <Link
                href="/about"
                className="text-xs font-semibold text-amber-700 hover:text-amber-800 underline shrink-0"
              >
                산출 방법론 보기 →
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {topOverall.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-800">
                    종합 지표 점수 상위 5종목 (통계 집계)
                  </h3>
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="py-2 px-3 font-semibold">종목</th>
                          <th className="py-2 px-2 font-semibold text-right">점수</th>
                          <th className="py-2 px-2 font-semibold text-right">일치율</th>
                          <th className="py-2 px-3 font-semibold">대표 기법</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {topOverall.map((s) => (
                          <tr key={s.code} className="hover:bg-slate-50/70">
                            <td className="py-2 px-3 font-semibold text-slate-900 whitespace-nowrap">
                              {s.name}{" "}
                              <span className="text-[10px] font-normal text-slate-400">
                                {s.market}
                              </span>
                            </td>
                            <td className="py-2 px-2 text-right font-bold text-amber-700">
                              {s.overall_score.toFixed(1)}
                            </td>
                            <td className="py-2 px-2 text-right text-slate-700">
                              {s.hit_rate !== null && s.hit_rate !== undefined
                                ? `${s.hit_rate.toFixed(1)}%`
                                : "-"}
                            </td>
                            <td className="py-2 px-3 text-slate-600 truncate max-w-[160px]">
                              {s.best_tech_name || "-"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {topHit.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-800">
                    과거 방향 일치율 상위 5종목 (표본 포함)
                  </h3>
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="py-2 px-3 font-semibold">종목</th>
                          <th className="py-2 px-2 font-semibold text-right">일치율</th>
                          <th className="py-2 px-2 font-semibold text-right">표본</th>
                          <th className="py-2 px-3 font-semibold">대표 기법</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {topHit.map((s) => (
                          <tr key={s.code} className="hover:bg-slate-50/70">
                            <td className="py-2 px-3 font-semibold text-slate-900 whitespace-nowrap">
                              {s.name}{" "}
                              <span className="text-[10px] font-normal text-slate-400">
                                {s.market}
                              </span>
                            </td>
                            <td className="py-2 px-2 text-right font-bold text-emerald-700">
                              {s.hit_rate !== null && s.hit_rate !== undefined
                                ? `${s.hit_rate.toFixed(1)}%`
                                : "-"}
                            </td>
                            <td className="py-2 px-2 text-right text-slate-600 whitespace-nowrap">
                              {s.hit_count ?? 0}/{s.total_judged ?? 0}
                            </td>
                            <td className="py-2 px-3 text-slate-600 truncate max-w-[160px]">
                              {s.best_tech_name || "-"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Featured Deep Guides Hub */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-amber-600 shrink-0" />
                차트 분석 핵심 학습 가이드 (총 {BEGINNER_GUIDES.length}편)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                단순 숫자 암기가 아니라 숫자 예시와 실패 사례까지 함께 익히는 실버카우연구소 칼럼입니다.
              </p>
            </div>
            <Link
              href="/guides"
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-800 shrink-0"
            >
              가이드 20편 전체 보기
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {featuredGuides.map((g) => (
              <Link
                key={g.slug}
                href={`/guides/${encodeURIComponent(g.slug)}`}
                className="group p-4 rounded-xl bg-slate-50 border border-slate-200 hover:border-amber-300 hover:bg-amber-50/30 transition flex flex-col justify-between gap-2"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-bold text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-full">
                      {g.category}
                    </span>
                    <span>약 {g.readMinutes}분</span>
                  </div>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-amber-800 leading-snug line-clamp-2">
                    {g.title}
                  </h3>
                  <p className="text-[11px] text-slate-600 leading-relaxed line-clamp-3">
                    {g.summary}
                  </p>
                </div>
                <span className="text-[11px] font-semibold text-amber-700 inline-flex items-center gap-1">
                  칼럼 읽기 <ArrowRight className="w-3 h-3" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* 7-Category 50-Technique Encyclopedia Index */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-amber-600 shrink-0" />
                7대 분야 50종 차트 기법 백과사전
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                각 기법의 계산 구조, 수치 예시 시뮬레이션, 잘 통하는 장세, 자주 하는 실수와 Q&amp;A를 정리했습니다.
              </p>
            </div>
            <Link
              href="/encyclopedia"
              className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-800 shrink-0"
            >
              50종 전체 목록 보기
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Object.entries(categoryGroups).map(([cat, items]) => (
              <div
                key={cat}
                className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2"
              >
                <h3 className="text-xs font-bold text-slate-800">
                  {cat} ({items.length}종)
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {items.slice(0, 4).map((item) => (
                    <Link
                      key={item.id}
                      href={`/encyclopedia/${encodeURIComponent(item.id)}`}
                      className="text-[11px] px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-amber-300 hover:text-amber-800 transition"
                    >
                      {item.name.split(" (")[0]}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
