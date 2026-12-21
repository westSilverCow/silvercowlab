import Link from "next/link";
import type { Metadata } from "next";
import { BookOpen, ArrowRight } from "lucide-react";
import { TECHNIQUE_ENCYCLOPEDIA } from "@/lib/encyclopedia";
import MobileTopNav from "@/components/MobileTopNav";

export const metadata: Metadata = {
  title: "50종 차트 분석 기법 백과사전",
  description:
    "다우 이론, 엘리어트 파동, 일목균형표, RSI, MACD, 볼린저 밴드 등 50개 기술적 분석 기법의 원리와 해석법을 쉽게 정리한 교과서형 백과사전",
  alternates: { canonical: "/encyclopedia" },
};

export default function EncyclopediaIndexPage() {
  const grouped = TECHNIQUE_ENCYCLOPEDIA.reduce<
    Record<string, typeof TECHNIQUE_ENCYCLOPEDIA>
  >((acc, item) => {
    acc[item.category] = acc[item.category] || [];
    acc[item.category].push(item);
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <MobileTopNav activeKey="encyclopedia" />
      <div className="max-w-5xl mx-auto py-6 sm:py-10 px-4 space-y-6">
        <header className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-amber-50 p-0.5 sm:p-1 ring-2 ring-amber-300 overflow-hidden shrink-0">
              <img
                src="/silvercow-study.jpg"
                alt="안경을 쓰고 공부하는 실버카우"
                className="w-full h-full object-cover object-top rounded-full"
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="hidden sm:inline w-5 h-5 text-amber-600 shrink-0" />
                <span>50종 차트 기법 백과사전</span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                7대 분야 {TECHNIQUE_ENCYCLOPEDIA.length}가지 기법의{" "}
                <strong className="text-amber-700">원리 · 해석법 · 한계점</strong>을 개별 문서로 정리했습니다.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              href="/guides"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200 hover:bg-slate-200 transition"
            >
              입문·심화 가이드 20선
            </Link>
            <Link
              href="/"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-500 text-white hover:bg-amber-600 transition shadow-xs"
            >
              차트 분석기로 이동
            </Link>
          </div>
        </header>

        <div className="bg-amber-50/80 border border-amber-200 rounded-2xl px-4 py-3 text-xs text-amber-900 leading-relaxed">
          ⚖️ <strong>학습 안내:</strong> 본 백과사전은 주식 차트 입문자가 기술적 지표의 원리와 통계적 한계를 올바르게 이해할 수 있도록 제작된 순수 교육 콘텐츠이며, 투자 권유나 매매 조언을 제공하지 않습니다.
        </div>

        <div className="space-y-6">
          {Object.entries(grouped).map(([category, items]) => (
            <section
              key={category}
              className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h2 className="text-base sm:text-lg font-bold text-amber-800">
                  {category}
                </h2>
                <span className="text-xs font-mono text-slate-500">
                  {items.length}종 수록
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {items.map((item) => (
                  <Link
                    key={item.id}
                    href={`/encyclopedia/${encodeURIComponent(item.id)}`}
                    className="group bg-slate-50/70 hover:bg-amber-50/60 border border-slate-200 hover:border-amber-300 rounded-xl p-4 space-y-2 transition flex flex-col justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900 group-hover:text-amber-800">
                          {item.name}
                        </h3>
                        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 shrink-0" />
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                        {item.whatIsIt}
                      </p>
                    </div>
                    <div className="text-[11px] font-semibold text-amber-700 pt-1">
                      원리 · 해석법 · 주의점 자세히 읽기 →
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>

        <footer className="flex flex-wrap gap-4 text-xs text-slate-500 pt-4 border-t border-slate-200">
          <Link href="/" className="hover:text-amber-700 underline">홈(차트 분석기)</Link>
          <Link href="/guides" className="hover:text-amber-700 underline">초보자 차트 가이드</Link>
          <Link href="/about" className="hover:text-amber-700 underline">서비스 소개</Link>
          <Link href="/contact" className="hover:text-amber-700 underline">문의하기</Link>
          <Link href="/privacy" className="hover:text-amber-700 underline">개인정보처리방침</Link>
          <Link href="/terms" className="hover:text-amber-700 underline">이용약관·면책고지</Link>
        </footer>
      </div>
    </div>
  );
}
