import Link from "next/link";
import type { Metadata } from "next";
import { ShieldCheck, Database, RefreshCw, BookOpen, Scale } from "lucide-react";

export const metadata: Metadata = {
  title: "서비스 소개 및 분석 방법론",
  description:
    "실버카우연구소(50개 차트 알고리즘 백테스팅 확률 판독기)의 데이터 출처, 50종 지표 점수 산출 체계, 미래 참조 방지 백테스트 원칙 및 일일 갱신 정책 안내",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 sm:py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-6 sm:space-y-8">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-white p-0.5 ring-2 ring-amber-300 shadow-xs overflow-hidden shrink-0">
              <img
                src="/silvercow-mascot.jpg"
                alt="실버카우"
                className="w-full h-full object-cover object-top rounded-full"
              />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                실버카우연구소 서비스 소개
              </h1>
              <p className="text-xs text-slate-500">
                50개 차트 알고리즘 백테스팅 확률 판독기 · 운영 원칙 및 분석 방법론
              </p>
            </div>
          </div>
          <Link
            href="/"
            className="px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold bg-amber-500 text-white hover:bg-amber-600 transition shrink-0 shadow-xs"
          >
            분석기로 돌아가기
          </Link>
        </div>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-3 text-sm text-slate-600 leading-relaxed">
          <h2 className="text-base sm:text-lg font-bold text-amber-700 flex items-center gap-2">
            <BookOpen className="w-4 h-4" />
            1. 제작 목적과 운영 철학
          </h2>
          <p>
            실버카우연구소(&lsquo;50개 차트 알고리즘 백테스팅 확률 판독기&rsquo;)는 주식 차트와 기술적 분석을 처음 접하는 개인 투자자들이 복잡한 전문 용어나 자극적인 종목 리딩에 휘둘리지 않고, <strong className="text-slate-900">객관적인 숫자와 과거 통계 데이터를 바탕으로 스스로 차트를 읽는 힘</strong>을 기를 수 있도록 만든 교육·통계 참고 플랫폼입니다.
          </p>
          <p>
            이동평균선, RSI, MACD, 일목균형표, 볼린저 밴드, 컵 앤 핸들 같은 50가지 고전·현대 기술적 분석 기법을 0~100점의 직관적인 지표로 요약하는 동시에, 각 기법이 실제로 어떤 원리로 계산되고 어떤 장세에서 잘 통하거나 실패하는지 교과서형 백과사전과 20편의 심층 학습 가이드로 무료 제공합니다.
          </p>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-3 text-sm text-slate-600 leading-relaxed">
          <h2 className="text-base sm:text-lg font-bold text-amber-700 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" />
            2. 50개 차트 알고리즘 및 백테스트 검증 방법론
          </h2>
          <ul className="space-y-2.5 list-disc list-inside">
            <li>
              <strong className="text-slate-900">7대 분야 50종 지표 체계:</strong> ① 거시 추세·파동·시장 구조(7종), ② 반전형 차트 패턴(8종), ③ 지속형 차트 패턴(7종), ④ 캔들스틱 패턴(7종), ⑤ 추세 추종 지표(8종), ⑥ 모멘텀·오실레이터(6종), ⑦ 변동성·거래량·시장 폭(7종)을 균형 있게 결합해 종합(Overall)·단기·중기·장기 성향별 가중 점수를 산출합니다.
            </li>
            <li>
              <strong className="text-slate-900">미래 참조 방지(No Look-Ahead Bias):</strong> 과거 날짜 t 시점의 점수를 계산할 때는 반드시 t 시점까지의 봉 데이터와 지수 데이터만 슬라이싱해 사용합니다. 미래 가격을 미리 들여다보지 않은 채 다음 주(또는 1봉 뒤) 실제 주가 방향과 얼마나 자주 일치했는지 기록합니다.
            </li>
            <li>
              <strong className="text-slate-900">표본 수 투명 공개 및 소표본 보정:</strong> 단순 승률 100%(예: 2회 중 2회)가 과장되어 보이지 않도록 판정 횟수(N)를 함께 표시하고, 종목별 기법 순위에서는 신뢰도 보정(베이즈 평활) 기준을 적용해 과최적화 착시를 줄입니다.
            </li>
            <li>
              <strong className="text-slate-900">가격 가정 시뮬레이션:</strong> 현재가 대비 등락 시나리오별로 50종 지표 점수가 어떻게 재계산되는지 구체적인 예시 가격으로 학습할 수 있게 구성했습니다.
            </li>
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-3 text-sm text-slate-600 leading-relaxed">
          <h2 className="text-base sm:text-lg font-bold text-amber-700 flex items-center gap-2">
            <Database className="w-4 h-4" />
            3. 데이터 출처 및 자동 갱신 정책
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1">
              <div className="font-bold text-slate-900">시세 및 시장 지수 데이터</div>
              <p className="text-slate-600 leading-relaxed">
                코스피·코스닥 상장 전종목(약 2,700개)의 공개 일봉·주봉·월봉 OHLCV 및 시장 지수 데이터를 FinanceDataReader / KRX 공개 시세 기반으로 수집·캐싱합니다.
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1">
              <div className="font-bold text-slate-900">기업 개요 및 재무 지표</div>
              <p className="text-slate-600 leading-relaxed">
                PER·PBR·ROE·부채비율·연간/분기 실적·주요주주·동종업종 정보는 공개 금융 정보 페이지를 바탕으로 일일 수집 상한을 두어 순차적으로 캐시·갱신합니다.
              </p>
            </div>
          </div>
          <p className="flex items-start gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 leading-relaxed">
            <RefreshCw className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
            <span>
              <strong>자동 갱신 스케줄:</strong> 평일(월~금) 장 마감 후 매일 오후 4시 20분(KST) 자동 배치가 실행되어 전종목 시세·50종 분석 점수·랭킹·과거 방향 일치율 데이터를 최신 상태로 업데이트합니다.
            </span>
          </p>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-3 text-sm text-slate-600 leading-relaxed">
          <h2 className="text-base sm:text-lg font-bold text-amber-700 flex items-center gap-2">
            <Scale className="w-4 h-4" />
            4. 편집 원칙 · 한계점 · 법적 고지
          </h2>
          <p>
            실버카우연구소는 특정 종목의 매수·매도 추천(리딩), 목표가 제시, 투자 자문 또는 유사투자자문 행위를 절대 제공하지 않습니다. 백과사전과 학습 가이드 문서는 기술적 분석의 원리뿐 아니라 횡보장 속임수(휩소), 표본 수 부족, 거시 악재 등 지표가 실패하는 상황까지 균형 있게 설명하는 것을 원칙으로 합니다.
          </p>
          <p>
            본 서비스의 데이터 오차, 오탈자, 계산 기준 문의 또는 저작권·개인정보 관련 요청은 <Link href="/contact" className="text-amber-700 font-semibold underline">문의하기 페이지</Link> 또는 운영 이메일(<span className="font-mono text-slate-800">hwanwkd@naver.com</span>)로 남겨주시면 검토 후 수정 반영합니다.
          </p>
          <p className="text-xs text-slate-500">
            운영 주체: 실버카우연구소 (silvercowlab.com) · 문의: hwanwkd@naver.com
          </p>
        </section>

        <footer className="flex flex-wrap gap-4 text-xs text-slate-500 pt-2">
          <Link href="/" className="hover:text-amber-700 underline">홈으로</Link>
          <Link href="/guides" className="hover:text-amber-700 underline">학습 가이드 20선</Link>
          <Link href="/encyclopedia" className="hover:text-amber-700 underline">50종 기법 백과</Link>
          <Link href="/contact" className="hover:text-amber-700 underline">문의하기</Link>
          <Link href="/privacy" className="hover:text-amber-700 underline">개인정보처리방침</Link>
          <Link href="/terms" className="hover:text-amber-700 underline">이용약관 및 면책고지</Link>
        </footer>
      </div>
    </div>
  );
}
