import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, BookOpen, AlertTriangle, Lightbulb } from "lucide-react";
import { TECHNIQUE_ENCYCLOPEDIA } from "@/lib/encyclopedia";
import MobileTopNav from "@/components/MobileTopNav";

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
  const prevEntry = idx > 0 ? TECHNIQUE_ENCYCLOPEDIA[idx - 1] : null;
  const nextEntry =
    idx < TECHNIQUE_ENCYCLOPEDIA.length - 1
      ? TECHNIQUE_ENCYCLOPEDIA[idx + 1]
      : null;

  const sameCategoryOthers = TECHNIQUE_ENCYCLOPEDIA.filter(
    (item) => item.category === entry.category && item.id !== entry.id
  ).slice(0, 4);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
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
              1. 핵심 원리와 탄생 배경
            </h2>
            <p>{entry.principle}</p>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-100">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              2. 백테스팅 확률 판독기에서의 점수(0~100점) 읽는 법
            </h2>
            <p>{entry.howToRead}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-3.5 text-xs space-y-1">
                <div className="font-bold text-rose-700">
                  ▲ 긍정 신호 점수 (60~100점) 조건
                </div>
                <p className="text-slate-700 leading-relaxed">
                  {entry.bullishRule}
                </p>
              </div>
              <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-3.5 text-xs space-y-1">
                <div className="font-bold text-sky-800">
                  ▼ 주의 신호 점수 (0~44점) 조건
                </div>
                <p className="text-slate-700 leading-relaxed">
                  {entry.bearishRule}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-1.5">
            <h2 className="text-sm font-bold text-amber-900 flex items-center gap-1.5">
              <Lightbulb className="w-4 h-4 text-amber-600" />
              3. 주린이 실전 참고 팁
            </h2>
            <p className="text-xs sm:text-sm text-amber-950 leading-relaxed">
              {entry.beginnerTip}
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs text-slate-600">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              4. 통계 활용 시 꼭 기억할 한계점 (속임수 신호 주의)
            </h2>
            <p className="leading-relaxed">
              차트 지표는 지나간 가격과 거래량을 공식에 넣어 계산한 결과입니다. 그래서 주가가 제자리에서 오르내리는 횡보장에서는 어제 긍정 신호였다가 오늘 바로 주의 신호로 바뀌는 &lsquo;속임수(휩소)&rsquo;가 자주 나옵니다. 또한 기업 실적, 금리, 뉴스에 따라 지표와 정반대로 움직일 수도 있습니다.
            </p>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-100">
            <h2 className="text-base font-bold text-slate-900">
              5. 자주 묻는 질문 (FAQ)
            </h2>
            <div className="space-y-2 text-xs text-slate-700">
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/70">
                <div className="font-bold text-slate-900">
                  Q. {entry.name} 점수가 80~90점대로 높으면 무조건 주가가 오르나요?
                </div>
                <p className="mt-1 leading-relaxed">
                  아닙니다. 점수가 높다는 건 현재 차트 모양이 긍정 기준에 가깝다는 요약일 뿐, 내일 주가를 보장하지 않습니다. 과거 승률 성적표에서 이 기법이 해당 종목과 얼마나 자주 같았는지, 또 다른 지표들과 기업 실적도 함께 확인하세요.
                </p>
              </div>
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/70">
                <div className="font-bold text-slate-900">
                  Q. 실제 국내 종목 차트에서는 어떻게 확인하나요?
                </div>
                <p className="mt-1 leading-relaxed">
                  <Link href="/" className="text-amber-700 font-semibold underline">
                    50개 차트 알고리즘 백테스팅 확률 판독기 홈
                  </Link>
                  에서 원하는 종목을 검색한 뒤 &lsquo;1. 주가 캔들 차트&rsquo; 또는 &lsquo;4. 기법 Top 50 순위&rsquo; 카드를 눌러 펼쳐보면 캔들 차트 위에서 바로 시각적으로 확인할 수 있습니다.
                </p>
              </div>
            </div>
          </div>
        </section>

        {sameCategoryOthers.length > 0 && (
          <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900">
              같은 분야의 다른 차트 기법 읽어보기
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
