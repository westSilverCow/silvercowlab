"use client";

import Link from "next/link";
import { useState } from "react";
import { BookOpen, Search, Sparkles, ArrowUpRight, ArrowDownRight, ExternalLink } from "lucide-react";
import { TECHNIQUE_ENCYCLOPEDIA, type EncyclopediaEntry } from "@/lib/encyclopedia";

const CATEGORIES: ("전체" | EncyclopediaEntry["category"])[] = [
  "전체",
  "1. 거시 추세·파동 및 시장 구조 이론",
  "2. 가격 차트 패턴 — 반전형",
  "3. 가격 차트 패턴 — 지속형",
  "4. 캔들스틱(봉차트) 패턴",
  "5. 추세 추종 보조지표",
  "6. 모멘텀·오실레이터 지표",
  "7. 변동성·거래량·시장 폭 지표",
];

export default function EncyclopediaView() {
  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState<"전체" | EncyclopediaEntry["category"]>("전체");

  const filtered = TECHNIQUE_ENCYCLOPEDIA.filter((item) => {
    const matchCat = selectedCat === "전체" || item.category === selectedCat;
    const q = search.trim().toLowerCase();
    const matchQuery =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.whatIsIt.toLowerCase().includes(q) ||
      item.principle.toLowerCase().includes(q) ||
      item.howToRead.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  return (
    <div className="space-y-5">
      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-amber-50 via-white to-slate-50 border border-amber-200 rounded-2xl p-4 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-white p-0.5 ring-2 ring-amber-300 overflow-hidden shrink-0 shadow-xs">
            <img
              src="/silvercow-study.jpg"
              alt="공부하는 실버카우 백과사전"
              className="w-full h-full object-cover object-top rounded-full"
            />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="hidden sm:inline w-5 h-5 text-amber-600 shrink-0" />
              <span>50종 차트 기법 백과사전</span>
            </h2>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              7대 분야 50종 기법의{" "}
              <strong className="text-amber-700">원리 · 수치 해석 · 강세/약세 기준</strong>을 쉽게 정리했습니다.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="text-xs px-3 py-1.5 rounded-xl bg-white border border-amber-200 text-amber-800 font-semibold">
            총 {TECHNIQUE_ENCYCLOPEDIA.length}종 수록 · 교육/참고용
          </span>
          <Link
            href="/encyclopedia"
            className="text-xs px-3 py-1.5 rounded-xl bg-amber-500 text-white hover:bg-amber-600 transition font-semibold inline-flex items-center gap-1"
          >
            전체 전문 페이지
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </section>

      {/* Search & Category Filter */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-xs">
        <div className="flex items-center bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 focus-within:border-amber-500">
          <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="기법 이름, 원리, 용어로 검색하세요 (예: 엘리어트, 컵 앤 핸들, RSI)"
            className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400 text-slate-900"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`text-[11px] sm:text-xs px-2.5 sm:px-3 py-1.5 rounded-full border transition ${
                selectedCat === cat
                  ? "bg-amber-500 text-white border-amber-500 font-bold"
                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300"
              }`}
            >
              {cat === "전체" ? `전체 (${TECHNIQUE_ENCYCLOPEDIA.length})` : cat}
            </button>
          ))}
        </div>
      </section>

      {/* Encyclopedia Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((item, idx) => (
          <article
            key={item.id}
            className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3 hover:border-slate-300 transition shadow-xs"
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <span className="text-[11px] text-amber-700 font-semibold">
                  {item.category}
                </span>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                  {idx + 1}. {item.name}
                </h3>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-500 shrink-0">
                {item.id}
              </span>
            </div>

            <div className="space-y-2.5 text-xs leading-relaxed">
              <div className="bg-amber-50/70 border border-amber-100 rounded-xl p-3">
                <div className="text-[11px] font-bold text-amber-800 mb-1 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  쉬운 개념 요약
                </div>
                <p className="text-slate-800">{item.whatIsIt}</p>
              </div>

              <div className="text-slate-700">
                <span className="font-bold text-slate-900">핵심 원리: </span>
                <span>{item.principle}</span>
              </div>

              <div className="text-slate-700">
                <span className="font-bold text-slate-900">점수 읽는 법: </span>
                <span>{item.howToRead}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-[11px]">
                <div className="bg-rose-50 border border-rose-200/70 rounded-lg p-2.5 text-rose-900 flex items-start gap-1.5">
                  <ArrowUpRight className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-rose-700">강세 기준:</strong> {item.bullishRule}
                  </span>
                </div>
                <div className="bg-sky-50 border border-sky-200/70 rounded-lg p-2.5 text-sky-900 flex items-start gap-1.5">
                  <ArrowDownRight className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-sky-700">약세 기준:</strong> {item.bearishRule}
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-amber-900 bg-slate-50 border border-slate-200/70 rounded-lg p-2.5">
                💡 <strong>활용 유의점:</strong> {item.beginnerTip}
              </p>

              <div className="pt-1 flex justify-end">
                <Link
                  href={`/encyclopedia/${item.id}`}
                  className="text-[11px] font-semibold text-amber-700 hover:text-amber-800 hover:underline inline-flex items-center gap-1"
                >
                  상세 해설·FAQ 전문 페이지 보기
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </div>
          </article>
        ))}

        {filtered.length === 0 && (
          <div className="col-span-2 py-12 text-center text-sm text-slate-500 bg-white rounded-2xl border border-slate-200">
            검색어와 일치하는 기법이 없습니다.
          </div>
        )}
      </section>
    </div>
  );
}
