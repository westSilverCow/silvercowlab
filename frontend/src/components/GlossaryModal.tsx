"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Search,
  X,
  Sparkles,
  ExternalLink,
  ShieldAlert,
} from "lucide-react";
import { CHART_GLOSSARY, type GlossaryItem } from "@/lib/glossary";
import { TECHNIQUE_ENCYCLOPEDIA, type EncyclopediaEntry } from "@/lib/encyclopedia";

interface GlossaryModalProps {
  open: boolean;
  onClose: () => void;
}

const SCORE_BANDS = [
  {
    range: "75 ~ 100점",
    label: "차트 힘 강함",
    badge: "bg-rose-100 text-rose-700 border-rose-200",
    card: "bg-rose-50/60 border-rose-200",
    desc: "50개 공식 중 다수가 '최근 주가가 평균선 위에서 강하게 움직인다'고 계산한 구간이에요. 단, 단기 과열(RSI 75↑)이면 쉬어갈 수 있으니 주의 신호도 함께 보세요.",
  },
  {
    range: "60 ~ 74점",
    label: "긍정 신호 우세",
    badge: "bg-amber-100 text-amber-800 border-amber-200",
    card: "bg-amber-50/60 border-amber-200",
    desc: "상승 쪽 지표가 하락 쪽보다 많은 구간이에요. 과거에 이처럼 점수가 높았을 때 실제 주가가 올랐던 비율(방향 일치 확률)을 성적표에서 함께 확인해 보세요.",
  },
  {
    range: "45 ~ 59점",
    label: "중립 · 팽팽함",
    badge: "bg-slate-200 text-slate-700 border-slate-300",
    card: "bg-slate-50 border-slate-200",
    desc: "오르는 힘과 내리는 힘이 5:5로 팽팽해 방향이 뚜렷하지 않은 구간이에요. 지지선(바닥)·저항선(천장) 부근 반응을 차분히 관찰하기 좋습니다.",
  },
  {
    range: "0 ~ 44점",
    label: "차트 약세 · 주의",
    badge: "bg-sky-100 text-sky-800 border-sky-200",
    card: "bg-sky-50/60 border-sky-200",
    desc: "주가가 한 달·석 달 평균선 아래로 내려온 구간이에요. 과거에 이처럼 점수가 낮았을 때 실제 주가가 내려갔던 비율도 함께 참고해 보세요.",
  },
];

const GLOSSARY_CATEGORIES: ("전체" | GlossaryItem["category"])[] = [
  "전체",
  "기초",
  "추세",
  "모멘텀",
  "거래량·변동성",
];

const TECH_CATEGORIES: ("전체" | EncyclopediaEntry["category"])[] = [
  "전체",
  "1. 거시 추세·파동 및 시장 구조 이론",
  "2. 가격 차트 패턴 — 반전형",
  "3. 가격 차트 패턴 — 지속형",
  "4. 캔들스틱(봉차트) 패턴",
  "5. 추세 추종 보조지표",
  "6. 모멘텀·오실레이터 지표",
  "7. 변동성·거래량·시장 폭 지표",
];

function shortTechCat(cat: string): string {
  if (cat === "전체") return "전체";
  return cat.replace(/^\d+\.\s*/, "").replace("가격 차트 패턴 — ", "");
}

export default function GlossaryModal({ open, onClose }: GlossaryModalProps) {
  const [tab, setTab] = useState<"guide" | "glossary" | "encyclopedia">("guide");
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState<"전체" | GlossaryItem["category"]>("전체");
  const [techCat, setTechCat] = useState<"전체" | EncyclopediaEntry["category"]>("전체");
  const bodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTo({ top: 0 });
    }
  }, [tab]);

  if (!open) return null;

  const q = search.trim().toLowerCase();

  const filteredTerms = CHART_GLOSSARY.filter((item) => {
    const matchCat = cat === "전체" || item.category === cat;
    const matchQuery =
      !q ||
      item.term.toLowerCase().includes(q) ||
      (item.aka && item.aka.toLowerCase().includes(q)) ||
      item.shortDesc.toLowerCase().includes(q) ||
      item.example.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  const filteredTechs = TECHNIQUE_ENCYCLOPEDIA.filter((item) => {
    const matchCat = techCat === "전체" || item.category === techCat;
    const matchQuery =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.whatIsIt.toLowerCase().includes(q) ||
      item.principle.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="실버카우 초보자 용어사전 및 50종 백과"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-3xl w-full max-w-4xl h-[88vh] sm:h-[85vh] max-h-[820px] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header (shrink-0 prevents vertical squeezing) */}
        <div className="shrink-0 px-4 sm:px-6 pt-3.5 pb-3 border-b border-slate-200 bg-gradient-to-r from-amber-50/70 via-white to-orange-50/40 space-y-3">
          <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto sm:hidden" />

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-white p-0.5 ring-2 ring-amber-300 overflow-hidden shrink-0 shadow-2xs">
                <img
                  src="/silvercow-study.jpg"
                  alt="공부하는 실버카우"
                  className="w-full h-full object-cover object-top rounded-full"
                />
              </div>
              <div className="min-w-0">
                <h2 className="font-extrabold text-sm sm:text-base text-slate-900 flex items-center gap-1.5">
                  <BookOpen className="hidden sm:inline w-4 h-4 text-amber-600 shrink-0" />
                  <span>실버카우 차트 백과 &amp; 용어사전</span>
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                  차트 점수 해석법부터 기초 용어 · 50종 기법 원리까지 한눈에
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="닫기"
              className="p-2 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100 shrink-0 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Modern Segmented 3-Tab Pill Control (zero clipping on PC & mobile) */}
          <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200/80">
            <button
              type="button"
              onClick={() => setTab("guide")}
              className={`py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition text-center ${
                tab === "guide"
                  ? "bg-white text-amber-700 shadow-xs border border-amber-200/80"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              1. 점수 읽는 법
            </button>
            <button
              type="button"
              onClick={() => setTab("glossary")}
              className={`py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition text-center ${
                tab === "glossary"
                  ? "bg-white text-amber-700 shadow-xs border border-amber-200/80"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              2. 기초 용어 ({CHART_GLOSSARY.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("encyclopedia")}
              className={`py-2 px-2 rounded-xl text-[11px] sm:text-xs font-bold transition text-center ${
                tab === "encyclopedia"
                  ? "bg-white text-amber-700 shadow-xs border border-amber-200/80"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              3. 50종 기법 ({TECHNIQUE_ENCYCLOPEDIA.length})
            </button>
          </div>
        </div>

        {/* Scrollable Content Area (flex-1 min-h-0 ensures header/tabs never collapse) */}
        <div
          ref={bodyRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-5 bg-slate-50/40"
        >
          {tab === "guide" && (
            <div className="space-y-5">
              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                  50개 차트 알고리즘 점수(0~100점)와 방향 일치율이란?
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  우리 판독기의 점수는 매수·매도를 권유하거나 내일 주가를 예언하는 도구가 아니라,{" "}
                  <strong className="text-amber-700">
                    50개 기술적 지표가 현재 시세에서 상승 쪽인지 하락 쪽인지 0~100점으로 요약한 통계 참고 지수
                  </strong>
                  입니다.
                </p>
                <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl px-3.5 py-2.5 text-xs text-emerald-950 leading-relaxed">
                  📌 <strong>과거 방향 일치 확률(%) 보는 법:</strong> 과거 10년 기록에서{" "}
                  <strong>점수가 높으면(60점↑) 실제 주가가 올라가고, 점수가 낮으면(45점↓) 실제 주가가 내려갔던 횟수 비율</strong>을 그대로 집계한 공부용 통계입니다. (미래 수익 보장 아님)
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  {SCORE_BANDS.map((b) => (
                    <div
                      key={b.range}
                      className={`rounded-2xl p-3.5 border ${b.card} space-y-1.5`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold font-mono text-slate-900">
                          {b.range}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${b.badge}`}
                        >
                          {b.label}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-700 leading-relaxed">
                        {b.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xs">
                <h3 className="text-sm font-extrabold text-slate-900">
                  초보자 3단계 학습 활용법
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-1">
                    <span className="inline-block text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                      STEP 1
                    </span>
                    <div className="font-bold text-slate-900">기간·봉 단위 바꾸기</div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      상단 [단기/중기/장기]와 [일봉/주봉/월봉]을 눌러 큰 흐름과 단기 흐름 차이를 비교해 보세요.
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-1">
                    <span className="inline-block text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                      STEP 2
                    </span>
                    <div className="font-bold text-slate-900">지지·저항 &amp; 재무 확인</div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      1번 차트 선 위치와 2번 가격 가정 테스트, 6번 재무 체력·지분구조까지 함께 점검하세요.
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-1">
                    <span className="inline-block text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                      STEP 3
                    </span>
                    <div className="font-bold text-slate-900">용어 · 50종 백과 공부</div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      모르는 지표 이름이 나오면 위 2번(기초 용어)·3번(50종 기법) 탭에서 바로 검색해 보세요.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === "glossary" && (
            <div className="space-y-3.5">
              <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-2.5 shadow-2xs">
                <div className="flex items-center bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 focus-within:border-amber-500 focus-within:bg-white transition gap-2">
                  <Search className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="궁금한 용어 검색 (예: 이격도, 골든크로스, 매물대)"
                    className="w-full bg-transparent text-xs sm:text-sm outline-none placeholder:text-slate-400 text-slate-900"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      aria-label="검색어 지우기"
                      className="p-0.5 rounded-full text-slate-400 hover:text-slate-700"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {GLOSSARY_CATEGORIES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCat(c)}
                        className={`text-[11px] px-2.5 py-1 rounded-full border transition ${
                          cat === c
                            ? "bg-amber-500 text-white border-amber-500 font-bold"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:border-amber-300"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  <span className="text-[11px] font-mono text-slate-500">
                    {filteredTerms.length}개 항목
                  </span>
                </div>
              </div>

              {filteredTerms.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
                  검색어와 일치하는 기초 용어가 없습니다. 다른 단어로 검색해 보세요.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredTerms.map((item) => (
                    <div
                      key={item.term}
                      className="bg-white border border-slate-200 hover:border-amber-300 rounded-2xl p-4 space-y-2 shadow-2xs transition flex flex-col justify-between"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-xs sm:text-sm font-extrabold text-amber-800">
                            {item.term}
                            {item.aka && (
                              <span className="ml-1.5 text-[10px] font-normal text-slate-500">
                                ({item.aka})
                              </span>
                            )}
                          </h4>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 shrink-0">
                            {item.category}
                          </span>
                        </div>
                        <p className="text-xs text-slate-800 leading-relaxed">
                          {item.shortDesc}
                        </p>
                      </div>
                      <p className="text-[11px] text-slate-600 bg-amber-50/60 border border-amber-100 rounded-xl px-2.5 py-2 leading-relaxed">
                        💡 {item.example}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "encyclopedia" && (
            <div className="space-y-3.5">
              <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-2.5 shadow-2xs">
                <div className="flex items-center bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 focus-within:border-amber-500 focus-within:bg-white transition gap-2">
                  <Search className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="50종 기법 검색 (예: 다우, 컵 앤 핸들, 일목균형표, RSI)"
                    className="w-full bg-transparent text-xs sm:text-sm outline-none placeholder:text-slate-400 text-slate-900"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      aria-label="검색어 지우기"
                      className="p-0.5 rounded-full text-slate-400 hover:text-slate-700"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {TECH_CATEGORIES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setTechCat(c)}
                        className={`text-[11px] px-2.5 py-1 rounded-full border transition ${
                          techCat === c
                            ? "bg-amber-500 text-white border-amber-500 font-bold"
                            : "bg-slate-50 text-slate-600 border-slate-200 hover:border-amber-300"
                        }`}
                      >
                        {shortTechCat(c)}
                      </button>
                    ))}
                  </div>
                  <span className="text-[11px] font-mono text-slate-500">
                    {filteredTechs.length}종
                  </span>
                </div>
              </div>

              {filteredTechs.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
                  검색 조건에 맞는 차트 기법이 없습니다.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredTechs.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white border border-slate-200 hover:border-amber-300 rounded-2xl p-4 space-y-2 text-xs leading-relaxed shadow-2xs flex flex-col justify-between transition"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-extrabold text-amber-800 text-sm">
                            {item.name}
                          </h4>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 shrink-0">
                            {shortTechCat(item.category)}
                          </span>
                        </div>
                        <p className="text-slate-800 font-medium">{item.whatIsIt}</p>
                        <div className="space-y-1 text-[11px] text-slate-600">
                          <p>
                            <strong className="text-slate-900">원리:</strong>{" "}
                            {item.principle}
                          </p>
                          <p>
                            <strong className="text-slate-900">해석법:</strong>{" "}
                            {item.howToRead}
                          </p>
                        </div>
                      </div>
                      <div className="pt-2 border-t border-slate-100 flex items-end justify-between gap-2">
                        <p className="text-[11px] text-amber-900 leading-snug">
                          💡 {item.beginnerTip}
                        </p>
                        <Link
                          href={`/encyclopedia/${encodeURIComponent(item.id)}`}
                          onClick={onClose}
                          className="text-[10px] font-bold text-amber-700 hover:underline inline-flex items-center gap-0.5 shrink-0"
                        >
                          상세
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sticky Modal Footer */}
        <div className="shrink-0 px-4 sm:px-6 py-2.5 border-t border-slate-200 bg-white flex items-center justify-between gap-3 text-[11px] text-slate-500">
          <span className="flex items-center gap-1.5 min-w-0 truncate">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span className="truncate">
              교육·학습 참고용 사전이며 특정 종목 매수·매도 추천(리딩)이 아닙니다.
            </span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold shrink-0 transition"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
