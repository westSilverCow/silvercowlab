"use client";

import { useState } from "react";
import {
  Building2,
  TrendingUp,
  ShieldCheck,
  Coins,
  PieChart,
  ChevronDown,
  ChevronUp,
  Info,
} from "lucide-react";
import type {
  FinancialPeriodColumn,
  FinancialRowItem,
  FundamentalsResponse,
} from "@/lib/api";
import MascotLoader from "@/components/MascotLoader";

interface CompanyInfoPanelProps {
  data: FundamentalsResponse | null;
  loading: boolean;
}

function formatKoreanShares(shares: number | null | undefined): string {
  if (shares === null || shares === undefined || Number.isNaN(shares)) return "";
  if (shares >= 100_000_000) {
    const eok = Math.floor(shares / 100_000_000);
    const man = Math.round((shares % 100_000_000) / 10_000);
    return man > 0
      ? `${eok}억 ${man.toLocaleString("ko-KR")}만주`
      : `${eok}억주`;
  }
  if (shares >= 10_000) {
    return `${Math.round(shares / 10_000).toLocaleString("ko-KR")}만주`;
  }
  return `${shares.toLocaleString("ko-KR")}주`;
}

function formatKoreanEok(val: number | null | undefined, unit: string): string {
  if (val === null || val === undefined || Number.isNaN(val)) return "-";
  if (unit === "억원") {
    const abs = Math.abs(val);
    const sign = val < 0 ? "-" : "";
    if (abs >= 10000) {
      const jo = Math.floor(abs / 10000);
      const eok = Math.round(abs % 10000);
      if (eok === 0) return `${sign}${jo.toLocaleString("ko-KR")}조`;
      return `${sign}${jo.toLocaleString("ko-KR")}조 ${eok.toLocaleString("ko-KR")}억`;
    }
    return `${sign}${Math.round(abs).toLocaleString("ko-KR")}억`;
  }
  if (unit === "%") {
    return `${val.toFixed(1)}%`;
  }
  if (unit === "배") {
    return `${val.toFixed(2)}배`;
  }
  if (unit === "원") {
    return `${Math.round(val).toLocaleString("ko-KR")}원`;
  }
  return val.toLocaleString("ko-KR");
}

function badgeToneForHealth(score: number) {
  if (score >= 75) {
    return {
      card: "bg-gradient-to-br from-emerald-50/90 via-white to-amber-50/40 border-emerald-200",
      scoreText: "text-emerald-700",
      badge: "bg-emerald-100 text-emerald-800 border-emerald-200",
      img: "/silvercow-bullish.jpg",
    };
  }
  if (score >= 58) {
    return {
      card: "bg-gradient-to-br from-amber-50/80 via-white to-slate-50 border-amber-200",
      scoreText: "text-amber-700",
      badge: "bg-amber-100 text-amber-800 border-amber-200",
      img: "/silvercow-mascot.jpg",
    };
  }
  if (score >= 42) {
    return {
      card: "bg-gradient-to-br from-slate-50 via-white to-amber-50/30 border-slate-200",
      scoreText: "text-slate-700",
      badge: "bg-slate-100 text-slate-700 border-slate-300",
      img: "/silvercow-neutral.jpg",
    };
  }
  return {
    card: "bg-gradient-to-br from-sky-50/80 via-white to-slate-50 border-sky-200",
    scoreText: "text-sky-700",
    badge: "bg-sky-100 text-sky-800 border-sky-200",
    img: "/silvercow-bearish.jpg",
  };
}

const CORE_FIN_LABELS = new Set([
  "매출액",
  "영업이익",
  "당기순이익",
  "영업이익률",
  "ROE",
  "부채비율",
]);

function MiniTrendBars({
  periods,
  rows,
}: {
  periods: FinancialPeriodColumn[];
  rows: FinancialRowItem[];
}) {
  const revRow = rows.find((r) => r.label === "매출액");
  const opRow = rows.find((r) => r.label === "영업이익");
  if (!revRow && !opRow) return null;

  const displayPeriods = periods.slice(-4);
  const revVals = displayPeriods.map((p) => revRow?.values[p.key] ?? null);
  const opVals = displayPeriods.map((p) => opRow?.values[p.key] ?? null);
  const maxAbs = Math.max(
    1,
    ...revVals.map((v) => Math.abs(v ?? 0)),
    ...opVals.map((v) => Math.abs(v ?? 0))
  );

  return (
    <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-bold text-slate-800">
          매출 · 영업이익 한눈에 비교
        </span>
        <div className="flex items-center gap-3 text-[10px] font-semibold">
          <span className="inline-flex items-center gap-1 text-slate-700">
            <span className="w-2.5 h-2.5 rounded-xs bg-amber-400 inline-block" />
            매출액
          </span>
          <span className="inline-flex items-center gap-1 text-rose-700">
            <span className="w-2.5 h-2.5 rounded-xs bg-rose-500 inline-block" />
            영업이익(흑자)
          </span>
          <span className="inline-flex items-center gap-1 text-sky-700">
            <span className="w-2.5 h-2.5 rounded-xs bg-sky-500 inline-block" />
            적자
          </span>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2 pt-1">
        {displayPeriods.map((p) => {
          const rv = revRow?.values[p.key] ?? null;
          const ov = opRow?.values[p.key] ?? null;
          const rvPct = rv !== null ? Math.max(6, Math.round((Math.abs(rv) / maxAbs) * 100)) : 0;
          const ovPct = ov !== null ? Math.max(6, Math.round((Math.abs(ov) / maxAbs) * 100)) : 0;
          const opLoss = (ov ?? 0) < 0;

          return (
            <div key={p.key} className="flex flex-col items-center space-y-1 min-w-0">
              <div className="w-full h-20 bg-white border border-slate-200/80 rounded-xl px-2 pt-2 pb-1 flex items-end justify-center gap-1.5">
                <div
                  className="w-3.5 sm:w-4 rounded-t bg-amber-400 transition-all"
                  style={{ height: `${rv !== null ? rvPct : 0}%` }}
                  title={`매출: ${formatKoreanEok(rv, "억원")}`}
                />
                <div
                  className={`w-3.5 sm:w-4 rounded-t transition-all ${
                    opLoss ? "bg-sky-500" : "bg-rose-500"
                  }`}
                  style={{ height: `${ov !== null ? ovPct : 0}%` }}
                  title={`영업이익: ${formatKoreanEok(ov, "억원")}`}
                />
              </div>
              <div className="text-[10px] font-mono font-bold text-slate-700 text-center">
                {p.title}
                {p.is_consensus ? "(E)" : ""}
              </div>
              <div className="text-[9px] text-slate-500 font-mono truncate max-w-full text-center">
                {ov !== null ? formatKoreanEok(ov, "억원") : "-"}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function CompanyInfoPanel({
  data,
  loading,
}: CompanyInfoPanelProps) {
  const [periodMode, setPeriodMode] = useState<"annual" | "quarter">("annual");
  const [showAllRows, setShowAllRows] = useState(false);

  if (loading && !data) {
    return (
      <MascotLoader
        message="실버카우가 기업 정보와 재무제표를 정리 중이에요!"
        subMessage="PER · PBR · 부채비율 · 최근 실적을 알기 쉽게 바꾸고 있습니다."
      />
    );
  }

  if (!data) {
    return (
      <div className="p-5 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
        기업·재무 정보를 아직 불러오지 못했습니다.
      </div>
    );
  }

  const tone = badgeToneForHealth(data.beginner_health_score);
  const periods =
    periodMode === "annual" ? data.annual_periods : data.quarter_periods;
  const allRows = periodMode === "annual" ? data.annual_rows : data.quarter_rows;
  const visibleRows = showAllRows
    ? allRows
    : allRows.filter((r) => CORE_FIN_LABELS.has(r.label));
  const extraCount = Math.max(
    0,
    allRows.length - allRows.filter((r) => CORE_FIN_LABELS.has(r.label)).length
  );

  // 52-week gauge position
  const curPrice = data.current_price ?? data.stock.close ?? null;
  let rangePct: number | null = null;
  if (
    curPrice !== null &&
    data.high_52w !== null &&
    data.high_52w !== undefined &&
    data.low_52w !== null &&
    data.low_52w !== undefined &&
    data.high_52w > data.low_52w
  ) {
    rangePct = Math.max(
      0,
      Math.min(
        100,
        Math.round(
          ((curPrice - data.low_52w) / (data.high_52w - data.low_52w)) * 100
        )
      )
    );
  }

  // 6 key beginner cards
  const metricsCards = [
    {
      title: "PER",
      sub: "본전 회수 햇수",
      value: data.per !== null && data.per !== undefined ? `${data.per.toFixed(2)}배` : "-",
      badge:
        data.per == null
          ? "표본 없음"
          : data.per <= 0
            ? "적자 구간"
            : data.per <= 12
              ? "부담 적은 편"
              : data.per <= 25
                ? "무난한 편"
                : "기대감 높음",
      badgeClass:
        data.per == null
          ? "bg-slate-100 text-slate-600"
          : data.per <= 0
            ? "bg-sky-100 text-sky-800"
            : data.per <= 12
              ? "bg-emerald-100 text-emerald-800"
              : data.per <= 25
                ? "bg-amber-100 text-amber-800"
                : "bg-rose-100 text-rose-700",
      explain:
        data.per && data.per > 0
          ? `지금 버는 이익으로 시총 모으는 데 약 ${data.per.toFixed(1)}년`
          : "적자 기업이거나 최근 순이익 기준 PER 산출이 어렵습니다.",
    },
    {
      title: "PBR",
      sub: "순자산 대비 주가",
      value: data.pbr !== null && data.pbr !== undefined ? `${data.pbr.toFixed(2)}배` : "-",
      badge:
        data.pbr == null
          ? "표본 없음"
          : data.pbr < 1
            ? "자산보다 저가"
            : data.pbr <= 2.5
              ? "적정 범위"
              : "성장 프리미엄",
      badgeClass:
        data.pbr == null
          ? "bg-slate-100 text-slate-600"
          : data.pbr < 1
            ? "bg-emerald-100 text-emerald-800"
            : data.pbr <= 2.5
              ? "bg-amber-100 text-amber-800"
              : "bg-rose-100 text-rose-700",
      explain:
        data.bps !== null && data.bps !== undefined
          ? `1주당 순자산 ${Math.round(data.bps).toLocaleString("ko-KR")}원 대비 주가 비율`
          : "회사가 가진 순자산(자본)에 비해 주가가 몇 배인지 뜻해요.",
    },
    {
      title: "ROE",
      sub: "자본 수익 효율",
      value: data.roe !== null && data.roe !== undefined ? `${data.roe.toFixed(1)}%` : "-",
      badge:
        data.roe == null
          ? "표본 없음"
          : data.roe >= 15
            ? "고효율 우량"
            : data.roe >= 8
              ? "양호"
              : data.roe > 0
                ? "보통"
                : "적자",
      badgeClass:
        data.roe == null
          ? "bg-slate-100 text-slate-600"
          : data.roe >= 15
            ? "bg-emerald-100 text-emerald-800"
            : data.roe >= 8
              ? "bg-amber-100 text-amber-800"
              : data.roe > 0
                ? "bg-slate-100 text-slate-700"
                : "bg-sky-100 text-sky-800",
      explain:
        data.roe !== null && data.roe !== undefined
          ? `내 돈 100원으로 1년간 ${data.roe.toFixed(1)}원 버는 효율`
          : "자기자본 대비 이익 비율(높을수록 돈 잘 버는 기업)",
    },
    {
      title: "부채비율",
      sub: "빚 부담 안전도",
      value:
        data.debt_ratio !== null && data.debt_ratio !== undefined
          ? `${data.debt_ratio.toFixed(1)}%`
          : "-",
      badge:
        data.debt_ratio == null
          ? "표본 없음"
          : data.debt_ratio <= 60
            ? "매우 탄탄"
            : data.debt_ratio <= 120
              ? "안정적"
              : data.debt_ratio <= 200
                ? "보통"
                : "빚 주의",
      badgeClass:
        data.debt_ratio == null
          ? "bg-slate-100 text-slate-600"
          : data.debt_ratio <= 60
            ? "bg-emerald-100 text-emerald-800"
            : data.debt_ratio <= 120
              ? "bg-amber-100 text-amber-800"
              : data.debt_ratio <= 200
                ? "bg-slate-100 text-slate-700"
                : "bg-sky-100 text-sky-800",
      explain: "자기 돈 대비 빌린 돈 비율 (100% 아래면 안정적인 편)",
    },
    {
      title: "영업이익률",
      sub: "본업 장사 마진",
      value:
        data.operating_margin !== null && data.operating_margin !== undefined
          ? `${data.operating_margin.toFixed(1)}%`
          : "-",
      badge:
        data.operating_margin == null
          ? "표본 없음"
          : data.operating_margin >= 15
            ? "알짜 고마진"
            : data.operating_margin >= 5
              ? "양호"
              : data.operating_margin > 0
                ? "박리다매"
                : "영업적자",
      badgeClass:
        data.operating_margin == null
          ? "bg-slate-100 text-slate-600"
          : data.operating_margin >= 15
            ? "bg-emerald-100 text-emerald-800"
            : data.operating_margin >= 5
              ? "bg-amber-100 text-amber-800"
              : data.operating_margin > 0
                ? "bg-slate-100 text-slate-700"
                : "bg-sky-100 text-sky-800",
      explain:
        data.operating_margin !== null && data.operating_margin !== undefined
          ? `100원 팔아서 남긴 본업 이익 ${data.operating_margin.toFixed(1)}원`
          : "매출 중 본업에서 남긴 이익 비율",
    },
    {
      title: "배당수익률",
      sub: "예상 현금 배당",
      value:
        data.dividend_yield !== null && data.dividend_yield !== undefined
          ? `${data.dividend_yield.toFixed(2)}%`
          : "0.00%",
      badge:
        data.dividend_yield && data.dividend_yield >= 3
          ? "고배당 편"
          : data.dividend_yield && data.dividend_yield > 0
            ? "배당 지급"
            : "무배당/미정",
      badgeClass:
        data.dividend_yield && data.dividend_yield >= 3
          ? "bg-emerald-100 text-emerald-800"
          : data.dividend_yield && data.dividend_yield > 0
            ? "bg-amber-100 text-amber-800"
            : "bg-slate-100 text-slate-600",
      explain:
        data.dividend_per_share && data.dividend_per_share > 0
          ? `1주당 약 ${Math.round(data.dividend_per_share).toLocaleString("ko-KR")}원 현금 배당`
          : "최근 결산 기준 현금 배당 내역이 적거나 없습니다.",
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. SilverCow Beginner Financial Verdict Card */}
      <div className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${tone.card}`}>
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white p-0.5 ring-2 ring-amber-300 shadow-xs overflow-hidden shrink-0">
            <img
              src={tone.img}
              alt="기업 재무를 설명하는 실버카우"
              className="w-full h-full object-cover object-top rounded-full"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-600 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                실버카우 재무 체력 요약
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${tone.badge}`}
              >
                {data.beginner_health_label}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className={`text-2xl sm:text-3xl font-extrabold font-mono ${tone.scoreText}`}>
                {data.beginner_health_score}
              </span>
              <span className="text-xs sm:text-sm font-semibold text-slate-500">
                / 100점
              </span>
            </div>
            <p className="text-xs sm:text-sm font-medium text-slate-800 mt-1 leading-relaxed">
              {data.beginner_verdict}
            </p>
          </div>
        </div>

        {data.beginner_tips.length > 0 && (
          <ul className="bg-white/85 border border-slate-200/80 rounded-xl p-3 space-y-1.5 text-xs text-slate-700 leading-relaxed">
            {data.beginner_tips.map((tip, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="text-amber-600 font-bold shrink-0">•</span>
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        )}

        {/* 52-Week Price Position Gauge */}
        {rangePct !== null &&
          data.low_52w !== null &&
          data.low_52w !== undefined &&
          data.high_52w !== null &&
          data.high_52w !== undefined && (
            <div className="bg-white/85 border border-slate-200/80 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-slate-800 flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  1년(52주) 가격 위치
                </span>
                <span className="font-mono font-bold text-amber-700">
                  바닥 대비 {rangePct}% 위치
                </span>
              </div>
              <div className="relative h-2.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 via-amber-400 to-rose-500 rounded-full"
                  style={{ width: `${Math.max(4, rangePct)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                <span>최저 {Math.round(data.low_52w).toLocaleString("ko-KR")}원</span>
                <span>최고 {Math.round(data.high_52w).toLocaleString("ko-KR")}원</span>
              </div>
            </div>
          )}
      </div>

      {/* 2. Symmetrical 2x3 Beginner Key Valuation Cards */}
      {data.has_financials && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-amber-600 shrink-0" />
              주린이 핵심 투자 지표 6가지
            </h4>
            <span className="text-[11px] text-slate-500">최근 결산·공시 기준</span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3">
            {metricsCards.map((card) => (
              <div
                key={card.title}
                className="min-w-0 bg-slate-50/90 border border-slate-200 rounded-2xl p-3 sm:p-3.5 flex flex-col justify-between space-y-1.5"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-extrabold text-slate-900">
                      {card.title}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${card.badgeClass}`}
                    >
                      {card.badge}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500">{card.sub}</div>
                  <div className="text-lg sm:text-xl font-extrabold font-mono text-slate-900 pt-0.5">
                    {card.value}
                  </div>
                </div>
                <p className="text-[10px] sm:text-[11px] text-slate-600 leading-snug pt-1 border-t border-slate-200/70">
                  {card.explain}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Corporate Overview + Market Cap / Foreign Share + Ownership Structure */}
      {(data.company_summary.length > 0 ||
        data.market_cap_text ||
        data.foreign_rate ||
        (data.shareholders && data.shareholders.length > 0)) && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-amber-600 shrink-0" />
              이 기업 뭐 하는 회사인가요?
            </h4>
          </div>

          {(data.market_cap_text || data.foreign_rate) && (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2">
                <div className="text-[10px] text-slate-500">시가총액 (기업 몸값)</div>
                <div className="text-xs sm:text-sm font-extrabold font-mono text-slate-900 mt-0.5">
                  {data.market_cap_text || "-"}
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2">
                <div className="text-[10px] text-slate-500">외국인 지분율</div>
                <div className="text-xs sm:text-sm font-extrabold font-mono text-slate-900 mt-0.5">
                  {data.foreign_rate || "-"}
                </div>
              </div>
            </div>
          )}

          {data.company_summary.length > 0 && (
            <div className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
              {data.company_summary.map((line, i) => (
                <p key={i} className="bg-amber-50/40 border border-amber-100 rounded-xl px-3 py-2">
                  {line}
                </p>
              ))}
            </div>
          )}

          {/* Ownership / Shareholder Structure */}
          {data.shareholders && data.shareholders.length > 0 && (() => {
            const barColors = [
              "bg-amber-500",
              "bg-emerald-500",
              "bg-sky-500",
              "bg-indigo-400",
              "bg-rose-400",
              "bg-teal-400",
            ];
            const dotColors = [
              "bg-amber-500",
              "bg-emerald-500",
              "bg-sky-500",
              "bg-indigo-400",
              "bg-rose-400",
              "bg-teal-400",
            ];
            const majorSum = data.shareholders.reduce((acc, s) => acc + s.ratio, 0);
            const otherPct = Math.max(0, Number((100 - majorSum).toFixed(2)));
            return (
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h5 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <PieChart className="w-4 h-4 text-amber-600 shrink-0" />
                    지분구조 (주요 주주 현황)
                  </h5>
                  <span className="text-[10px] font-mono text-slate-500">
                    주요 주주 합계 {majorSum.toFixed(1)}%
                  </span>
                </div>

                {/* Stacked Ownership Ratio Bar */}
                <div className="h-3 w-full bg-slate-200 rounded-full overflow-hidden flex">
                  {data.shareholders.map((sh, i) => (
                    <div
                      key={`${sh.name}-${i}`}
                      className={`${barColors[i % barColors.length]} h-full`}
                      style={{ width: `${Math.max(1.5, Math.min(100, sh.ratio))}%` }}
                      title={`${sh.name}: ${sh.ratio.toFixed(2)}%`}
                    />
                  ))}
                  {otherPct > 0 && (
                    <div
                      className="bg-slate-300 h-full flex-1"
                      title={`기타·유통 주주: ${otherPct.toFixed(2)}%`}
                    />
                  )}
                </div>

                {/* Shareholder Rows */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {data.shareholders.map((sh, i) => (
                    <div
                      key={`${sh.name}-row-${i}`}
                      className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 text-xs min-w-0"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${dotColors[i % dotColors.length]}`}
                        />
                        <span className="font-semibold text-slate-800 truncate">
                          {sh.name}
                        </span>
                      </div>
                      <div className="text-right shrink-0 font-mono">
                        <span className="font-extrabold text-slate-900">
                          {sh.ratio.toFixed(1)}%
                        </span>
                        {sh.shares ? (
                          <span className="ml-1.5 text-[10px] text-slate-500">
                            ({formatKoreanShares(sh.shares)})
                          </span>
                        ) : null}
                      </div>
                    </div>
                  ))}
                  {otherPct > 0 && (
                    <div className="flex items-center justify-between gap-2 bg-slate-50/70 border border-slate-200/70 rounded-xl px-3 py-2 text-xs min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-300 shrink-0" />
                        <span className="font-medium text-slate-600 truncate">
                          기타 소액·유통 주주
                        </span>
                      </div>
                      <span className="font-mono font-bold text-slate-600 shrink-0">
                        약 {otherPct.toFixed(1)}%
                      </span>
                    </div>
                  )}
                </div>

                {data.ownership_summary && (
                  <p className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 leading-relaxed">
                    💡 {data.ownership_summary}
                  </p>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* 4. Financial Statements (Annual / Quarter Toggle + Mobile Card View + Desktop Table) */}
      {(data.annual_rows.length > 0 || data.quarter_rows.length > 0) && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <h4 className="text-sm font-bold text-slate-900">
                실적 흐름 &amp; 재무제표 요약
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                (E) 표시는 증권사 예상 추정치이며, 금액은 보기 쉽게 조/억 단위로 바꿨습니다.
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setPeriodMode("annual")}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  periodMode === "annual"
                    ? "bg-amber-500 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                연간 실적
              </button>
              <button
                type="button"
                onClick={() => setPeriodMode("quarter")}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                  periodMode === "quarter"
                    ? "bg-amber-500 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                분기 실적
              </button>
            </div>
          </div>

          <MiniTrendBars periods={periods} rows={allRows} />

          {/* Mobile Card Layout (zero horizontal scroll or broken table cells) */}
          <div className="space-y-2.5 md:hidden">
            {visibleRows.map((row) => {
              const displayCols = periods.slice(-4);
              return (
                <div
                  key={row.label}
                  className="bg-slate-50 border border-slate-200/90 rounded-xl p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      {row.label}
                    </span>
                    {row.unit && (
                      <span className="text-[10px] font-medium text-slate-500 bg-white border border-slate-200 px-2 py-0.5 rounded-full">
                        단위: {row.unit}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {displayCols.map((p) => {
                      const val = row.values[p.key];
                      const isNeg = val !== null && val !== undefined && val < 0;
                      return (
                        <div
                          key={p.key}
                          className="bg-white border border-slate-200/70 rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-1.5 min-w-0"
                        >
                          <span className="text-[10px] font-mono text-slate-500 shrink-0">
                            {p.title}
                            {p.is_consensus ? "(E)" : ""}
                          </span>
                          <span
                            className={`text-xs font-bold font-mono truncate ${
                              isNeg ? "text-sky-700" : "text-slate-900"
                            }`}
                          >
                            {formatKoreanEok(val, row.unit)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Financial Table */}
          <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2.5 px-3 font-bold">항목</th>
                  {periods.map((p) => (
                    <th key={p.key} className="py-2.5 px-3 text-right font-mono">
                      {p.title}
                      {p.is_consensus ? (
                        <span className="ml-0.5 text-[10px] text-amber-700">(E)</span>
                      ) : null}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => (
                  <tr
                    key={row.label}
                    className="border-b border-slate-100 last:border-none hover:bg-amber-50/30"
                  >
                    <td className="py-2 px-3 font-semibold text-slate-800 whitespace-nowrap">
                      {row.label}{" "}
                      {row.unit && (
                        <span className="text-[10px] font-normal text-slate-400">
                          ({row.unit})
                        </span>
                      )}
                    </td>
                    {periods.map((p) => {
                      const val = row.values[p.key];
                      const isNeg = val !== null && val !== undefined && val < 0;
                      return (
                        <td
                          key={p.key}
                          className={`py-2 px-3 text-right font-mono font-medium whitespace-nowrap ${
                            isNeg ? "text-sky-700" : "text-slate-800"
                          }`}
                        >
                          {formatKoreanEok(val, row.unit)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {extraCount > 0 && (
            <button
              type="button"
              onClick={() => setShowAllRows((prev) => !prev)}
              className="w-full py-2 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-200 text-xs font-bold text-slate-700 flex items-center justify-center gap-1 transition"
            >
              {showAllRows ? (
                <>
                  핵심 지표만 간단히 보기 <ChevronUp className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  세부 재무지표 {extraCount}개 더 보기 (PER·PBR·유보율·배당금 등){" "}
                  <ChevronDown className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          )}
        </div>
      )}

      {/* Disclaimer */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-[11px] text-slate-500 flex items-start gap-2 leading-relaxed">
        <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
        <span>
          기업·재무제표 요약은 공개된 공시·실적 자료를 초보자 학습용으로 정리한 참고 정보입니다. 컨센서스(E) 수치는 추정치이며 실제 공시와 달라질 수 있고, 매수·매도 추천이나 투자 자문이 아닙니다.
        </span>
      </div>
    </div>
  );
}
