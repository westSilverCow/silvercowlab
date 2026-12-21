import Link from "next/link";
import type { Metadata } from "next";
import { GraduationCap, Clock, ArrowRight } from "lucide-react";
import { BEGINNER_GUIDES } from "@/lib/guides";
import MobileTopNav from "@/components/MobileTopNav";

export const metadata: Metadata = {
  title: "주식 차트 입문·심화 학습 가이드 20선",
  description:
    "실버카우와 함께 배우는 이동평균선, 이격도, 거래량 장대봉, 갭, 4대 재무지표, RSI, 볼린저 밴드, MACD, ATR 변동성, 백테스트 편향 방지 등 20편 심층 학습 칼럼",
  alternates: { canonical: "/guides" },
};

export default function GuidesIndexPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <MobileTopNav activeKey="guides" />
      <div className="max-w-4xl mx-auto py-6 sm:py-10 px-4 space-y-6">
        <header className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-amber-50 p-0.5 sm:p-1 ring-2 ring-amber-300 overflow-hidden shrink-0">
              <img
                src="/silvercow-study.jpg"
                alt="안경 쓰고 공부하는 실버카우"
                className="w-full h-full object-cover object-top rounded-full"
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
                <GraduationCap className="hidden sm:inline w-5 h-5 text-amber-600 shrink-0" />
                <span>주식 차트 입문 가이드</span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                지표를 맹신하지 않고 올바르게 읽는 눈을 기르는 {BEGINNER_GUIDES.length}편의 실버카우 차트 교과서입니다.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              href="/encyclopedia"
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200 hover:bg-slate-200 transition"
            >
              50종 기법 백과사전
            </Link>
            <Link
              href="/"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-500 text-white hover:bg-amber-600 transition shadow-xs"
            >
              차트 분석기로 이동
            </Link>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {BEGINNER_GUIDES.map((guide, i) => (
            <Link
              key={guide.slug}
              href={`/guides/${encodeURIComponent(guide.slug)}`}
              className="group bg-white border border-slate-200 hover:border-amber-300 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-3 transition"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                    {i + 1}강 · {guide.category}
                  </span>
                  <span className="text-slate-500 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    약 {guide.readMinutes}분 읽기
                  </span>
                </div>
                <h2 className="text-base font-bold text-slate-900 group-hover:text-amber-700 leading-snug">
                  {guide.title}
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                  {guide.summary}
                </p>
              </div>
              <div className="text-xs font-semibold text-amber-700 inline-flex items-center gap-1 pt-2 border-t border-slate-100">
                전문 읽어보기
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Link>
          ))}
        </div>

        <footer className="flex flex-wrap gap-4 text-xs text-slate-500 pt-4 border-t border-slate-200">
          <Link href="/" className="hover:text-amber-700 underline">홈</Link>
          <Link href="/encyclopedia" className="hover:text-amber-700 underline">50종 백과사전</Link>
          <Link href="/about" className="hover:text-amber-700 underline">서비스 소개</Link>
          <Link href="/contact" className="hover:text-amber-700 underline">문의하기</Link>
          <Link href="/privacy" className="hover:text-amber-700 underline">개인정보처리방침</Link>
          <Link href="/terms" className="hover:text-amber-700 underline">이용약관·면책고지</Link>
        </footer>
      </div>
    </div>
  );
}
