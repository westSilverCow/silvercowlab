"use client";

import { useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  SlidersHorizontal,
  HelpCircle,
  LineChart,
  Loader2,
} from "lucide-react";
import type {
  AnalysisReportResponse,
  TechniqueResult,
  TradingStyle,
} from "@/lib/api";
import {
  METRIC_META,
  TECHNIQUE_GUIDES,
  formatMetricValue,
} from "@/lib/glossary";
import { getMascotForScore } from "@/lib/mascot";
import InfoTip from "@/components/InfoTip";

interface AnalysisDashboardProps {
  report: AnalysisReportResponse;
  activeStyle: TradingStyle;
  onStyleChange: (style: TradingStyle) => void;
  loading?: boolean;
  focusedTechId?: string | null;
  onFocusTechOnChart?: (tech: TechniqueResult) => void;
}

const STYLE_OPTIONS: {
  key: TradingStyle;
  label: string;
  subLabel: string;
  desc: string;
}[] = [
  { key: "overall", label: "종합", subLabel: "전체 균형", desc: "50개 차트 공식 골고루 합산" },
  { key: "scalp", label: "단기", subLabel: "며칠~2주", desc: "거래량·단기 탄력 비중을 높여 계산" },
  { key: "swing", label: "중기", subLabel: "2주~2달", desc: "추세 방향·차트 패턴 비중을 높여 계산" },
  { key: "long", label: "장기", subLabel: "수개월+", desc: "큰 추세·장기 평균선 비중을 높여 계산" },
];

function scoreTone(score: number | null) {
  if (score === null) {
    return {
      text: "text-slate-400",
      bar: "bg-slate-300",
      badge: "bg-slate-100 text-slate-600 border-slate-200",
    };
  }
  if (score >= 70) {
    return {
      text: "text-rose-600",
      bar: "bg-rose-500",
      badge: "bg-rose-50 text-rose-700 border-rose-200",
    };
  }
  if (score >= 55) {
    return {
      text: "text-amber-600",
      bar: "bg-amber-500",
      badge: "bg-amber-50 text-amber-800 border-amber-200",
    };
  }
  if (score >= 42) {
    return {
      text: "text-slate-700",
      bar: "bg-slate-400",
      badge: "bg-slate-100 text-slate-700 border-slate-200",
    };
  }
  return {
    text: "text-sky-600",
    bar: "bg-sky-500",
    badge: "bg-sky-50 text-sky-700 border-sky-200",
  };
}

function TechniqueCard({
  tech,
  isFocused,
  onFocusOnChart,
}: {
  tech: TechniqueResult;
  isFocused?: boolean;
  onFocusOnChart?: (tech: TechniqueResult) => void;
}) {
  const [showMetrics, setShowMetrics] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const tone = scoreTone(tech.score);
  const guide = TECHNIQUE_GUIDES[tech.id];

  return (
    <div
      className={`bg-white border rounded-2xl p-4 flex flex-col justify-between space-y-3 shadow-xs transition ${
        isFocused
          ? "border-amber-500 ring-2 ring-amber-200"
          : "border-slate-200 hover:border-slate-300"
      }`}
    >
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] text-slate-500">{tech.category}</span>
            </div>
            <h4 className="font-bold text-sm text-slate-900 leading-snug">
              {tech.name}
            </h4>
            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
              {guide && (
                <button
                  type="button"
                  onClick={() => setShowGuide((v) => !v)}
                  className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border transition ${
                    showGuide
                      ? "bg-amber-100 border-amber-300 text-amber-800 font-semibold"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:border-amber-300 hover:text-amber-700"
                  }`}
                >
                  <HelpCircle className="w-3 h-3" />
                  {showGuide ? "설명 닫기" : "쉽게 배우기"}
                </button>
              )}
              {onFocusOnChart && (
                <button
                  type="button"
                  onClick={() => onFocusOnChart(tech)}
                  className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border transition ${
                    isFocused
                      ? "bg-rose-100 border-rose-300 text-rose-700 font-semibold"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:border-rose-300 hover:text-rose-700"
                  }`}
                >
                  <LineChart className="w-3 h-3" />
                  {isFocused ? "차트 표시 중" : "차트에서 보기"}
                </button>
              )}
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className={`text-xl font-extrabold font-mono ${tone.text}`}>
              {tech.score !== null ? `${tech.score.toFixed(0)}점` : "N/A"}
            </div>
            <span
              className={`inline-block text-[10px] px-2 py-0.5 rounded-full border font-medium ${tone.badge}`}
            >
              {tech.signal_label}
            </span>
          </div>
        </div>

        {/* Beginner Concept Drawer */}
        {showGuide && guide && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-1.5 text-[11px] leading-relaxed text-slate-700">
            <div>
              <span className="font-bold text-amber-800">이게 뭐예요? </span>
              <span>{guide.whatIsIt}</span>
            </div>
            <div>
              <span className="font-bold text-amber-800">핵심 원리: </span>
              <span>{guide.principle}</span>
            </div>
            <div>
              <span className="font-bold text-amber-800">해석 방법: </span>
              <span>{guide.howToRead}</span>
            </div>
            <div className="text-amber-900 bg-white/70 rounded-lg p-2">
              💡 <strong>실버카우 팁:</strong> {guide.beginnerTip}
            </div>
          </div>
        )}

        {/* Score Bar */}
        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full ${tone.bar} transition-all duration-300`}
            style={{ width: `${tech.score ?? 0}%` }}
          />
        </div>

        {/* Beginner Explanation */}
        <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 border border-slate-100 rounded-xl p-2.5">
          {tech.summary_easy}
        </p>

        {/* Up / Down Conditions */}
        <div className="space-y-1.5 text-[11px] leading-relaxed">
          <div className="flex items-start gap-1.5 bg-rose-50 border border-rose-200/70 rounded-lg p-2 text-rose-900">
            <ArrowUpRight className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
            <span>
              <strong className="text-rose-700">점수가 올라가려면 (예시 조건):</strong>{" "}
              {tech.up_condition}
            </span>
          </div>
          <div className="flex items-start gap-1.5 bg-sky-50 border border-sky-200/70 rounded-lg p-2 text-sky-900">
            <ArrowDownRight className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
            <span>
              <strong className="text-sky-700">점수가 내려가려면 (예시 조건):</strong>{" "}
              {tech.down_condition}
            </span>
          </div>
        </div>
      </div>

      {Object.keys(tech.metrics).length > 0 && (
        <div className="pt-1 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setShowMetrics((v) => !v)}
            className="text-[11px] text-slate-500 hover:text-slate-800 font-medium"
          >
            {showMetrics ? "▲ 실제 숫자·기준선 접기" : "▼ 실제 숫자·기준선 쉽게 보기"}
          </button>
          {showMetrics && (
            <div className="mt-2 space-y-1.5">
              {Object.entries(tech.metrics).map(([k, v]) => {
                const meta = METRIC_META[k];
                return (
                  <div
                    key={k}
                    className="bg-slate-50 border border-slate-200/70 rounded-lg px-2.5 py-1.5 flex flex-col gap-0.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-700 font-medium">
                        {meta ? meta.label : k}
                      </span>
                      <span className="font-mono font-bold text-amber-700">
                        {formatMetricValue(k, v)}
                      </span>
                    </div>
                    {meta?.hint && (
                      <span className="text-[10px] text-slate-500">
                        {meta.hint}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AnalysisDashboard({
  report,
  activeStyle,
  onStyleChange,
  loading = false,
  focusedTechId,
  onFocusTechOnChart,
}: AnalysisDashboardProps) {
  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [signalView, setSignalView] = useState<
    "all" | "split" | "bullish" | "bearish" | "neutral"
  >("split");
  const [hideNa, setHideNa] = useState<boolean>(false);
  const tone = scoreTone(report.overall_score);
  const mascot = getMascotForScore(report.overall_score);

  const catFiltered = report.techniques.filter((t) => {
    const catOk = selectedCat === "all" || t.category_key === selectedCat;
    const naOk = !hideNa || t.status !== "na";
    return catOk && naOk;
  });

  const bullishTechs = [...catFiltered]
    .filter((t) => t.status === "bullish")
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const bearishTechs = [...catFiltered]
    .filter((t) => t.status === "bearish")
    .sort((a, b) => (a.score ?? 100) - (b.score ?? 100));
  const neutralTechs = catFiltered.filter((t) => t.status === "neutral");

  const filteredTechniques = catFiltered.filter((t) => {
    if (signalView === "bullish") return t.status === "bullish";
    if (signalView === "bearish") return t.status === "bearish";
    if (signalView === "neutral") return t.status === "neutral";
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Style Selector + Overall SilverCow Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Score & Style Tabs */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 flex-wrap">
              <SlidersHorizontal className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="text-sm font-bold text-slate-900">
                기간별 차트 점수 (0~100점)
              </span>
              <InfoTip
                title="기간별 차트 점수란?"
                content="예: 단기 78점, 장기 42점이면 '최근 며칠은 반등했지만 몇 달짜리 큰 흐름은 아직 약한 상태'라는 뜻이에요. 매수·매도 추천이나 미래 예측이 아닌 현재 차트 상태 요약입니다."
              />
              {loading && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  계산 중
                </span>
              )}
            </div>
            <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 border border-slate-200">
              {STYLE_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onStyleChange(opt.key)}
                  title={opt.desc}
                  className={`px-1.5 sm:px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-medium transition text-center ${
                    activeStyle === opt.key
                      ? "bg-amber-500 text-white font-bold shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <div className="leading-tight font-bold whitespace-nowrap">
                    {opt.label}{" "}
                    <span className="font-mono">
                      {report.style_scores[opt.key]?.toFixed(0)}
                    </span>
                  </div>
                  <div
                    className={`text-[9px] sm:text-[10px] leading-tight mt-0.5 whitespace-nowrap ${
                      activeStyle === opt.key ? "text-amber-100" : "text-slate-500"
                    }`}
                  >
                    {opt.subLabel}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Dynamic Mood SilverCow Hero Box */}
          <div
            className={`flex flex-col sm:flex-row items-center gap-4 border rounded-2xl p-4 transition ${mascot.cardClass}`}
          >
            <div className="flex items-center gap-4 shrink-0">
              <div
                className={`w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white p-1 ring-2 ${mascot.ringClass} shadow-sm overflow-hidden shrink-0`}
              >
                <img
                  src={mascot.src}
                  alt={mascot.alt}
                  className="w-full h-full object-cover object-top rounded-full"
                />
              </div>
              <div>
                <div className="flex items-center gap-1 text-xs text-slate-600">
                  <span>
                    {STYLE_OPTIONS.find((s) => s.key === activeStyle)?.label} 강도 지수
                  </span>
                  <InfoTip
                    title="0~100점 기준은 어떻게 읽나요?"
                    content="예: 75점은 '최근 주가가 평균 가격보다 위에 있고 거래량도 받쳐주는 편'이란 뜻이에요. 70점↑=좋음(신난 실버카우) / 55~69점=무난(미소) / 42~54점=보통(고민) / 41점↓=약함(걱정). 투자 추천이 아닙니다."
                  />
                </div>
                <div className={`text-3xl sm:text-4xl font-extrabold font-mono ${tone.text}`}>
                  {report.overall_score.toFixed(1)}
                  <span className="text-sm font-normal text-slate-500 ml-1">
                    / 100
                  </span>
                </div>
                <span
                  className={`inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full border font-semibold ${mascot.badgeClass}`}
                >
                  {mascot.moodLabel}
                </span>
              </div>
            </div>

            <div className="flex-1 space-y-2 text-center sm:text-left">
              <span
                className={`inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full border font-semibold ${tone.badge}`}
              >
                <Sparkles className="w-3 h-3" />
                {report.regime_tag}
              </span>
              <p className="text-sm font-medium text-slate-800 leading-relaxed">
                &ldquo;{report.easy_headline}&rdquo;
              </p>
              {report.style_reasons?.[activeStyle] && (
                <p className="text-xs text-slate-700 bg-white/80 border border-slate-200/80 rounded-lg px-2.5 py-1.5 text-left">
                  📌 <strong>기간별 산출 이유:</strong>{" "}
                  {report.style_reasons[activeStyle]}
                </p>
              )}
              <p className="text-[11px] text-slate-500">
                기준일: {report.as_of} · 7대 분야 {report.techniques.length}종 반영 (미감지 패턴 제외)
              </p>
            </div>
          </div>

          {/* Bullish vs Risk Factors */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-rose-700 flex items-center gap-2 whitespace-nowrap">
                  <img
                    src="/silvercow-bullish.jpg"
                    alt="긍정 표정 실버카우"
                    className="w-7 h-7 rounded-full object-cover object-top ring-1 ring-rose-300 bg-white shrink-0"
                  />
                  점수 올린 강세 Top 3
                </h4>
                <a
                  href="#techniques-breakdown"
                  onClick={() => setSignalView("bullish")}
                  className="text-[11px] font-semibold text-rose-600 hover:underline whitespace-nowrap shrink-0"
                >
                  강세만 보기 →
                </a>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                {report.bullish_factors.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>
            <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-bold text-sky-800 flex items-center gap-2 whitespace-nowrap">
                  <img
                    src="/silvercow-bearish.jpg"
                    alt="걱정 표정 실버카우"
                    className="w-7 h-7 rounded-full object-cover object-top ring-1 ring-sky-300 bg-white shrink-0"
                  />
                  점수 깎은 주의 Top 3
                </h4>
                <a
                  href="#techniques-breakdown"
                  onClick={() => setSignalView("bearish")}
                  className="text-[11px] font-semibold text-sky-700 hover:underline whitespace-nowrap shrink-0"
                >
                  주의만 보기 →
                </a>
              </div>
              <ul className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                {report.risk_factors.map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Right: What-If Simulator */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3 shadow-xs">
          <div>
            <h3 className="text-sm font-bold text-amber-700 flex items-center gap-1.5">
              가격 가정별 점수 변화 테스트 (예시)
              <InfoTip
                title="가격 가정 테스트란?"
                content="내일 주가를 맞히는 기능이 아니에요! '만약 +5% 오른 가격을 넣으면 50개 차트 공식 점수가 몇 점으로 바뀔까?'를 미리 계산해 보는 연습 도구예요."
              />
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              예) 주가가 ±2%, ±5% 움직인다고 가정하면 점수가 어떻게 바뀔까요? (예측 아님)
            </p>
          </div>
          <div className="space-y-2.5">
            {report.what_if_scenarios.map((sc) => {
              const up = sc.score_delta >= 0;
              const match = sc.label.match(/^(.+?)\s*\((.+)\)$/);
              const scTitle = match ? match[1] : sc.label;
              const scCond = match ? match[2] : null;
              return (
                <div
                  key={sc.label}
                  className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-800 truncate">
                      {scTitle}
                    </span>
                    <span
                      className={`text-xs font-bold font-mono px-2 py-0.5 rounded shrink-0 whitespace-nowrap ${
                        up
                          ? "bg-rose-100 text-rose-700"
                          : "bg-sky-100 text-sky-700"
                      }`}
                    >
                      {sc.projected_score.toFixed(1)}점 ({up ? "+" : ""}
                      {sc.score_delta.toFixed(1)})
                    </span>
                  </div>
                  {scCond && (
                    <div className="text-[10px] font-semibold text-amber-700">
                      가정 조건: {scCond}
                    </div>
                  )}
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {sc.explanation}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Category Summary Cards (symmetrical 2x4 grid on mobile, 4x2 on desktop) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={() => setSelectedCat("all")}
          className={`min-w-0 text-left rounded-2xl p-3 sm:p-3.5 border transition shadow-xs flex flex-col justify-between ${
            selectedCat === "all"
              ? "bg-amber-50 border-amber-400"
              : "bg-white border-slate-200 hover:border-slate-300"
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-xs font-bold text-slate-800">
                0. 전체 7대 분야
              </span>
              <span className={`text-base font-extrabold font-mono shrink-0 ${tone.text}`}>
                {report.overall_score.toFixed(0)}점
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-1.5 leading-relaxed">
              50개 차트 공식 종합 점수입니다. 각 카드를 눌러 분야별로 모아볼 수 있어요.
            </p>
          </div>
          <div className="text-[10px] text-amber-700 font-semibold mt-2">
            {report.techniques.filter((t) => t.status !== "na").length}/{report.techniques.length}종 활성 · 전체 보기
          </div>
        </button>

        {report.categories.map((cat) => {
          const catTone = scoreTone(cat.score);
          const isSelected = selectedCat === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              onClick={() =>
                setSelectedCat((prev) => (prev === cat.key ? "all" : cat.key))
              }
              className={`min-w-0 text-left rounded-2xl p-3 sm:p-3.5 border transition shadow-xs flex flex-col justify-between ${
                isSelected
                  ? "bg-amber-50 border-amber-400"
                  : "bg-white border-slate-200 hover:border-slate-300"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-1.5">
                  <span className="text-xs font-bold text-slate-800 leading-snug">
                    {cat.name}
                  </span>
                  <span className={`text-base font-extrabold font-mono shrink-0 ${catTone.text}`}>
                    {cat.score !== null ? `${cat.score.toFixed(0)}점` : "미감지"}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1.5 leading-relaxed">
                  {cat.easy_comment}
                </p>
              </div>
              <div className="text-[10px] text-slate-400 mt-2">
                {cat.active_count}/{cat.total_count}종 활성 · 눌러서 필터
              </div>
            </button>
          );
        })}
      </section>

      {/* Techniques Breakdown */}
      <section id="techniques-breakdown" className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              50개 기법 상세 분석 (
              {signalView === "split"
                ? `긍정 ${bullishTechs.length} · 주의 ${bearishTechs.length}`
                : `${filteredTechniques.length}종`}
              )
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              각 카드의 <span className="text-amber-700 font-semibold">쉽게 배우기</span>로 원리를 읽고,{" "}
              <span className="text-rose-600 font-semibold">차트에서 보기</span>로 선 위치를 확인하세요.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              aria-label="차트 기법 분야 필터"
              value={selectedCat}
              onChange={(e) => setSelectedCat(e.target.value)}
              className="bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-amber-500"
            >
              <option value="all">전체 분야 ({report.techniques.length}종)</option>
              {report.categories.map((cat) => (
                <option key={cat.key} value={cat.key}>
                  {cat.name} ({cat.active_count}종 활성)
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={hideNa}
                onChange={(e) => setHideNa(e.target.checked)}
                className="accent-amber-500"
              />
              미감지 숨기기
            </label>
          </div>
        </div>

        {/* Positive vs Negative Grouping Tabs */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSignalView("split")}
            className={`text-[11px] sm:text-xs px-2.5 sm:px-3 py-1.5 rounded-full border transition flex items-center gap-1 ${
              signalView === "split"
                ? "bg-slate-900 text-white border-slate-900 font-bold"
                : "bg-white text-slate-700 border-slate-300 hover:border-slate-400 font-medium"
            }`}
          >
            강세·약세 함께 ({bullishTechs.length} vs {bearishTechs.length})
          </button>
          <button
            type="button"
            onClick={() => setSignalView("bullish")}
            className={`text-[11px] sm:text-xs px-2.5 sm:px-3 py-1.5 rounded-full border transition ${
              signalView === "bullish"
                ? "bg-rose-500 text-white border-rose-500 font-bold"
                : "bg-rose-50 text-rose-700 border-rose-200 hover:border-rose-300 font-medium"
            }`}
          >
            강세만 ({bullishTechs.length})
          </button>
          <button
            type="button"
            onClick={() => setSignalView("bearish")}
            className={`text-[11px] sm:text-xs px-2.5 sm:px-3 py-1.5 rounded-full border transition ${
              signalView === "bearish"
                ? "bg-sky-600 text-white border-sky-600 font-bold"
                : "bg-sky-50 text-sky-700 border-sky-200 hover:border-sky-300 font-medium"
            }`}
          >
            주의만 ({bearishTechs.length})
          </button>
          <button
            type="button"
            onClick={() => setSignalView("neutral")}
            className={`text-[11px] sm:text-xs px-2.5 sm:px-3 py-1.5 rounded-full border transition ${
              signalView === "neutral"
                ? "bg-slate-600 text-white border-slate-600 font-bold"
                : "bg-slate-100 text-slate-700 border-slate-200 hover:border-slate-300"
            }`}
          >
            중립 ({neutralTechs.length})
          </button>
          <button
            type="button"
            onClick={() => setSignalView("all")}
            className={`text-[11px] sm:text-xs px-2.5 sm:px-3 py-1.5 rounded-full border transition ${
              signalView === "all"
                ? "bg-amber-500 text-white border-amber-500 font-bold"
                : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
            }`}
          >
            전체 ({catFiltered.length})
          </button>
        </div>

        {signalView === "split" ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Positive Group */}
            <div className="bg-rose-50/40 border border-rose-200 rounded-2xl p-3.5 sm:p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-rose-700 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-rose-500" />
                  긍정적인 차트기법 모음 ({bullishTechs.length}종)
                </h4>
                <span className="text-[11px] text-rose-600 font-medium">
                  60점 이상 · 높은 점수순
                </span>
              </div>
              {bullishTechs.length > 0 ? (
                <div className="space-y-3">
                  {bullishTechs.map((tech) => (
                    <TechniqueCard
                      key={tech.id}
                      tech={tech}
                      isFocused={focusedTechId === tech.id}
                      onFocusOnChart={onFocusTechOnChart}
                    />
                  ))}
                </div>
              ) : (
                <div className="bg-white border border-rose-100 rounded-xl p-4 text-xs text-slate-500">
                  현재 필터 범위에서 60점 이상 긍정(강세) 기법이 없습니다.
                </div>
              )}
            </div>

            {/* Negative Group */}
            <div className="bg-sky-50/40 border border-sky-200 rounded-2xl p-3.5 sm:p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-sky-800 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-sky-600" />
                  부정적인 차트기법 모음 ({bearishTechs.length}종)
                </h4>
                <span className="text-[11px] text-sky-700 font-medium">
                  45점 미만 · 낮은 점수순
                </span>
              </div>
              {bearishTechs.length > 0 ? (
                <div className="space-y-3">
                  {bearishTechs.map((tech) => (
                    <TechniqueCard
                      key={tech.id}
                      tech={tech}
                      isFocused={focusedTechId === tech.id}
                      onFocusOnChart={onFocusTechOnChart}
                    />
                  ))}
                </div>
              ) : (
                <div className="bg-white border border-sky-100 rounded-xl p-4 text-xs text-slate-500">
                  현재 필터 범위에서 45점 미만 부정(약세) 기법이 없습니다.
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredTechniques.length > 0 ? (
              filteredTechniques.map((tech) => (
                <TechniqueCard
                  key={tech.id}
                  tech={tech}
                  isFocused={focusedTechId === tech.id}
                  onFocusOnChart={onFocusTechOnChart}
                />
              ))
            ) : (
              <div className="col-span-full bg-white border border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-500">
                선택한 조건에 해당하는 기법이 없습니다. 필터를 변경해 보세요.
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
