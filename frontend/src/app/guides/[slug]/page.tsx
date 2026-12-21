import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, Clock, AlertTriangle, BookOpen, CheckCircle2, Calculator } from "lucide-react";
import { BEGINNER_GUIDES } from "@/lib/guides";
import { TECHNIQUE_ENCYCLOPEDIA } from "@/lib/encyclopedia";
import MobileTopNav from "@/components/MobileTopNav";

export async function generateStaticParams() {
  return BEGINNER_GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = BEGINNER_GUIDES.find((g) => g.slug === slug);
  if (!guide) return { title: "입문 가이드" };
  return {
    title: guide.title,
    description: guide.summary,
    alternates: { canonical: `/guides/${encodeURIComponent(guide.slug)}` },
  };
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guideIdx = BEGINNER_GUIDES.findIndex((g) => g.slug === slug);
  const guide = guideIdx >= 0 ? BEGINNER_GUIDES[guideIdx] : undefined;
  if (!guide) notFound();

  const prevGuide = guideIdx > 0 ? BEGINNER_GUIDES[guideIdx - 1] : null;
  const nextGuide =
    guideIdx < BEGINNER_GUIDES.length - 1
      ? BEGINNER_GUIDES[guideIdx + 1]
      : null;

  const relatedTechs = TECHNIQUE_ENCYCLOPEDIA.filter((t) =>
    guide.relatedTechniqueIds.includes(t.id)
  );

  const guideUrl = `https://silvercowlab.com/guides/${encodeURIComponent(guide.slug)}`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: guide.title,
      description: guide.summary,
      inLanguage: "ko-KR",
      mainEntityOfPage: guideUrl,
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
        { "@type": "ListItem", position: 2, name: "학습 가이드", item: "https://silvercowlab.com/guides" },
        { "@type": "ListItem", position: 3, name: guide.title, item: guideUrl },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <MobileTopNav activeKey="guides" />
      <article className="max-w-3xl mx-auto py-6 sm:py-10 px-4 space-y-6">
        <nav className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <Link
            href="/guides"
            className="inline-flex items-center gap-1 hover:text-amber-700 font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            입문 가이드 목록으로
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href="/encyclopedia"
              className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-amber-300"
            >
              50종 백과사전
            </Link>
            <Link
              href="/"
              className="px-3 py-1.5 rounded-lg bg-amber-500 text-white font-semibold hover:bg-amber-600"
            >
              백테스팅 판독기 열기
            </Link>
          </div>
        </nav>

        <header className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-3">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-amber-50 p-1 ring-2 ring-amber-300 overflow-hidden shrink-0">
              <img
                src="/silvercow-study.jpg"
                alt="안경을 쓰고 설명하는 실버카우"
                className="w-full h-full object-cover object-top rounded-full"
              />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[11px]">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                  {guide.category}
                </span>
                <span className="text-slate-500 inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  약 {guide.readMinutes}분 읽기
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
                {guide.title}
              </h1>
              <p className="text-xs text-slate-500">{guide.subtitle}</p>
              <p className="text-[11px] text-slate-400 pt-0.5">
                작성: 실버카우연구소 편집팀 · 최종 검토: 2026-12-21 · 교육·통계 참고용
              </p>
            </div>
          </div>
          <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed bg-slate-50 border border-slate-200/80 rounded-xl p-4">
            {guide.summary}
          </p>

          {/* Key 3 Takeaways Box */}
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-2">
            <div className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              오늘 배울 핵심 3줄 요약
            </div>
            <ul className="space-y-1.5 text-xs sm:text-sm text-emerald-950 leading-relaxed">
              {guide.keyTakeaways.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-mono font-bold text-emerald-700 shrink-0">
                    {idx + 1}.
                  </span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </header>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 shadow-xs space-y-6 text-sm sm:text-[15px] text-slate-700 leading-7">
          {guide.sections.map((sec) => (
            <div key={sec.heading} className="space-y-3">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 border-l-4 border-amber-500 pl-3">
                {sec.heading}
              </h2>
              <div className="space-y-3 text-slate-700">
                {sec.body.split("\n\n").map((para, pIdx) => (
                  <p key={pIdx}>{para}</p>
                ))}
              </div>
            </div>
          ))}

          {/* Concrete Numeric Example Card */}
          <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-4 sm:p-5 space-y-2">
            <h2 className="text-sm font-extrabold text-sky-900 flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-sky-600 shrink-0" />
              {guide.numericExample.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              {guide.numericExample.scenario}
            </p>
            <p className="text-xs sm:text-sm font-semibold text-sky-950 bg-white/80 border border-sky-200/80 rounded-lg p-3 leading-relaxed">
              💡 {guide.numericExample.result}
            </p>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-1.5">
            <h2 className="text-sm font-bold text-amber-900 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              주린이가 가장 흔히 하는 실수
            </h2>
            <p className="text-xs sm:text-sm text-amber-950 leading-relaxed">
              {guide.commonMistake}
            </p>
          </div>

          <div className="text-[11px] text-slate-500 bg-slate-50 border border-slate-200/80 rounded-xl p-3">
            ⚖️ 교육·참고 안내: 본 글은 차트 분석 원리를 쉽게 설명하기 위한 학습 콘텐츠이며, 특정 종목에 대한 매수·매도 추천(리딩)이나 미래 수익 보장을 제공하지 않습니다.
          </div>
        </section>

        {/* Prev / Next Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          {prevGuide ? (
            <Link
              href={`/guides/${encodeURIComponent(prevGuide.slug)}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-amber-300 text-slate-700 font-semibold max-w-full sm:max-w-[48%]"
            >
              <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">이전 강: {prevGuide.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {nextGuide && (
            <Link
              href={`/guides/${encodeURIComponent(nextGuide.slug)}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-amber-300 text-slate-700 font-semibold max-w-full sm:max-w-[48%] ml-auto"
            >
              <span className="truncate">다음 강: {nextGuide.title}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          )}
        </div>

        {relatedTechs.length > 0 && (
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-amber-600" />
              이 가이드와 연결된 백과사전 기법
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {relatedTechs.map((t) => (
                <Link
                  key={t.id}
                  href={`/encyclopedia/${encodeURIComponent(t.id)}`}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-amber-300 text-xs transition"
                >
                  <div className="font-bold text-slate-900">{t.name}</div>
                  <div className="text-slate-500 mt-1 line-clamp-2">
                    {t.whatIsIt}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <footer className="flex flex-wrap gap-4 text-xs text-slate-500 pt-4 border-t border-slate-200">
          <Link href="/" className="hover:text-amber-700 underline">홈</Link>
          <Link href="/guides" className="hover:text-amber-700 underline">입문 가이드</Link>
          <Link href="/encyclopedia" className="hover:text-amber-700 underline">50종 백과사전</Link>
          <Link href="/about" className="hover:text-amber-700 underline">서비스 소개</Link>
          <Link href="/contact" className="hover:text-amber-700 underline">문의하기</Link>
          <Link href="/privacy" className="hover:text-amber-700 underline">개인정보처리방침</Link>
          <Link href="/terms" className="hover:text-amber-700 underline">이용약관·면책고지</Link>
        </footer>
      </article>
    </div>
  );
}
