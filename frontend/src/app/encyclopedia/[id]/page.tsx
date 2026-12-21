import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  AlertTriangle,
  Lightbulb,
  Calculator,
  Compass,
  Layers,
} from "lucide-react";
import { TECHNIQUE_ENCYCLOPEDIA } from "@/lib/encyclopedia";
import { ENCYCLOPEDIA_DETAILS } from "@/lib/encyclopediaDetails";
import MobileTopNav from "@/components/MobileTopNav";

const NAME_BY_ID = new Map(
  TECHNIQUE_ENCYCLOPEDIA.map((item) => [item.id, item.name])
);

function formatComboNote(raw: string): {
  cleanText: string;
  mentionedIds: string[];
} {
  const mentionedIds: string[] = [];
  const cleanText = raw.replace(/\(([a-z0-9_,\s]+)\)/g, (match, group: string) => {
    const tokens = group
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (tokens.length > 0 && tokens.every((t) => NAME_BY_ID.has(t))) {
      for (const t of tokens) {
        if (!mentionedIds.includes(t)) mentionedIds.push(t);
      }
      return "";
    }
    return match;
  });
  return { cleanText: cleanText.replace(/\s{2,}/g, " ").trim(), mentionedIds };
}

export async function generateStaticParams() {
  return TECHNIQUE_ENCYCLOPEDIA.map((item) => ({ id: item.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const entry = TECHNIQUE_ENCYCLOPEDIA.find((item) => item.id === id);
  if (!entry) return { title: "기법 백과사전" };
  return {
    title: `${entry.name} 원리 및 차트 해석법`,
    description: `${entry.whatIsIt} ${entry.principle}`,
    alternates: { canonical: `/encyclopedia/${encodeURIComponent(entry.id)}` },
  };
}

export default async function EncyclopediaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const idx = TECHNIQUE_ENCYCLOPEDIA.findIndex((item) => item.id === id);
  if (idx === -1) notFound();

  const entry = TECHNIQUE_ENCYCLOPEDIA[idx];
  const detail = ENCYCLOPEDIA_DETAILS[entry.id];
  const combo = detail ? formatComboNote(detail.comboNote) : null;

  const prevEntry = idx > 0 ? TECHNIQUE_ENCYCLOPEDIA[idx - 1] : null;
  const nextEntry =
    idx < TECHNIQUE_ENCYCLOPEDIA.length - 1
      ? TECHNIQUE_ENCYCLOPEDIA[idx + 1]
      : null;

  const sameCategoryOthers = TECHNIQUE_ENCYCLOPEDIA.filter(
    (item) => item.category === entry.category && item.id !== entry.id
  ).slice(0, 4);

  const pageUrl = `https://silvercowlab.com/encyclopedia/${encodeURIComponent(entry.id)}`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: `${entry.name} 원리 및 차트 해석법`,
      description: `${entry.whatIsIt} ${entry.principle}`,
      inLanguage: "ko-KR",
      mainEntityOfPage: pageUrl,
      datePublished: "2026-12-06",
      dateModified: "2026-12-21",
      author: {
        "@type": "Organization",
        name: "실버카우연구소 편집팀",
        url: "https://silvercowlab.com/about",
      },
      publisher: {
        "@type": "Organization",
        name: "실버카우연구소",
        url: "https://silvercowlab.com/",
        logo: {
          "@type": "ImageObject",
          url: "https://silvercowlab.com/icon-192.png",
        },
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "홈", item: "https://silvercowlab.com/" },
        { "@type": "ListItem", position: 2, name: "50종 기법 백과사전", item: "https://silvercowlab.com/encyclopedia" },
        { "@type": "ListItem", position: 3, name: entry.name, item: pageUrl },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <MobileTopNav activeKey="encyclopedia" />
      <article className="max-w-3xl mx-auto py-6 sm:py-10 px-4 space-y-6">
        <nav className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <Link
            href="/encyclopedia"
            className="inline-flex items-center gap-1 hover:text-amber-700 font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            50종 백과사전 목록으로
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/guides"
              className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-amber-300"
            >
              입문 가이드
            </Link>
            <Link
              href="/"
              className="px-3 py-1.5 rounded-lg bg-amber-500 text-white font-semibold hover:bg-amber-600"
            >
              차트 분석기 열기
            </Link>
          </div>
        </nav>

        <header className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-3">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-amber-50 p-1 ring-2 ring-amber-300 overflow-hidden shrink-0">
              <img
                src="/silvercow-study.jpg"
                alt="차트를 공부하는 실버카우"
                className="w-full h-full object-cover object-top rounded-full"
              />
            </div>
            <div className="space-y-1">
              <span className="inline-block text-[11px] font-bold text-amber-800 bg-amber-100 border border-amber-200 px-2.5 py-0.5 rounded-full">
                {entry.category}
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {entry.name}
              </h1>
              <p className="text-[11px] text-slate-400">
                작성: 실버카우연구소 편집팀 · 최종 검토: 2026-12-21 · 교육·통계 참고용
              </p>
            </div>
          </div>
          <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 border border-slate-200/80 rounded-xl p-4">
            {entry.whatIsIt}
          </p>
        </header>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5 text-sm text-slate-700 leading-relaxed">
          <div className="space-y-2">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-600" />
              1. 핵심 원리와 배경
            </h2>
            <p>{entry.principle}</p>
            {detail && (
              <p className="text-xs sm:text-sm text-slate-600 bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 leading-relaxed">
                <strong className="text-slate-800">구성·산출 방식: </strong>
                {detail.formulaOrStructure}
              </p>
            )}
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              2. 점수(0~100점) 해석 기준
            </h2>
            <p>{entry.howToRead}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-3.5 text-xs space-y-1">
                <div className="font-bold text-rose-700">
                  ▲ 긍정 신호 (60~100점)
                </div>
                <p className="text-slate-700 leading-relaxed">
                  {entry.bullishRule}
                </p>
              </div>
              <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-3.5 text-xs space-y-1">
                <div className="font-bold text-sky-800">
                  ▼ 주의 신호 (0~44점)
                </div>
                <p className="text-slate-700 leading-relaxed">
                  {entry.bearishRule}
                </p>
              </div>
            </div>
          </div>

          {detail && (
            <>
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-1.5">
                <h2 className="text-sm sm:text-base font-bold text-emerald-900 flex items-center gap-1.5">
                  <Calculator className="w-4 h-4 text-emerald-700" />
                  3. 숫자로 보는 예시 시뮬레이션
                </h2>
                <p className="text-xs sm:text-sm text-emerald-950 leading-relaxed">
                  {detail.numericExample}
                </p>
              </div>

              <div className="space-y-2 pt-2">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-amber-600" />
                  4. 잘 통하는 장세 vs 주의할 장세
                </h2>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {detail.marketContext}
                </p>
              </div>

              <div className="space-y-2 pt-2">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  5. 함께 보기 좋은 기법 조합
                </h2>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  {combo?.cleanText}
                </p>
                {combo && combo.mentionedIds.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {combo.mentionedIds.map((tid) => (
                      <Link
                        key={tid}
                        href={`/encyclopedia/${encodeURIComponent(tid)}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 hover:bg-indigo-100 transition"
                      >
                        {NAME_BY_ID.get(tid)}
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-1.5">
                <h2 className="text-sm font-bold text-amber-900 flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4 text-amber-600" />
                  6. 실전 참고 팁
                </h2>
                <p className="text-xs sm:text-sm text-amber-950 leading-relaxed">
                  {entry.beginnerTip}
                </p>
              </div>

              <div className="bg-rose-50/60 border border-rose-200 rounded-xl p-4 space-y-1.5">
                <h2 className="text-sm font-bold text-rose-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600" />
                  7. 자주 하는 실수
                </h2>
                <p className="text-xs sm:text-sm text-rose-950 leading-relaxed">
                  {detail.commonMistake}
                </p>
              </div>

              <div className="space-y-2 pt-3 border-t border-slate-100">
                <h2 className="text-base font-bold text-slate-900">
                  8. {entry.name} 핵심 Q&amp;A
                </h2>
                <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 space-y-1.5 text-xs sm:text-sm">
                  <div className="font-bold text-slate-900">
                    Q. {detail.faqQuestion}
                  </div>
                  <p className="text-slate-700 leading-relaxed">
                    {detail.faqAnswer}
                  </p>
                </div>
              </div>
            </>
          )}

          <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
            ※ 본 설명은 공개된 기술적 분석 이론과 과거 시세 데이터를 바탕으로 작성한 교육·통계 참고 자료이며, 특정 종목의 투자 권유나 수익 보장을 의미하지 않습니다.
          </p>
        </section>

        {sameCategoryOthers.length > 0 && (
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900">
              같은 분야의 다른 차트 기법
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {sameCategoryOthers.map((other) => (
                <Link
                  key={other.id}
                  href={`/encyclopedia/${encodeURIComponent(other.id)}`}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-amber-300 text-xs transition"
                >
                  <div className="font-bold text-slate-900">{other.name}</div>
                  <div className="text-slate-500 mt-1 line-clamp-1">
                    {other.whatIsIt}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="flex items-center justify-between gap-3 text-xs">
          {prevEntry ? (
            <Link
              href={`/encyclopedia/${encodeURIComponent(prevEntry.id)}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-amber-300 text-slate-700 font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              이전: {prevEntry.name}
            </Link>
          ) : (
            <span />
          )}
          {nextEntry && (
            <Link
              href={`/encyclopedia/${encodeURIComponent(nextEntry.id)}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-amber-300 text-slate-700 font-medium"
            >
              다음: {nextEntry.name}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        <footer className="flex flex-wrap gap-4 text-xs text-slate-500 pt-4 border-t border-slate-200">
          <Link href="/" className="hover:text-amber-700 underline">홈</Link>
          <Link href="/encyclopedia" className="hover:text-amber-700 underline">50종 백과사전</Link>
          <Link href="/guides" className="hover:text-amber-700 underline">입문 가이드</Link>
          <Link href="/about" className="hover:text-amber-700 underline">서비스 소개</Link>
          <Link href="/contact" className="hover:text-amber-700 underline">문의하기</Link>
          <Link href="/privacy" className="hover:text-amber-700 underline">개인정보처리방침</Link>
          <Link href="/terms" className="hover:text-amber-700 underline">이용약관·면책고지</Link>
        </footer>
      </article>
    </div>
  );
}
