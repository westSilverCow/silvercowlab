import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "서비스 소개",
  description:
    "50개 차트 알고리즘 백테스팅 확률 판독기의 과거 방향 일치율 산출 원리, 초보자 3초 판독 철학 및 데이터 안내",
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
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">서비스 소개</h1>
              <p className="text-xs text-slate-500">
                50개 차트 알고리즘 백테스팅 확률 판독기 (실버카우 차트 연구소)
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
          <h2 className="text-base sm:text-lg font-bold text-amber-700">
            1. 왜 50개 차트 알고리즘 백테스팅 확률 판독기를 만들었나요?
          </h2>
          <p>
            주식 차트를 처음 접하는 입문자들은 이동평균선, RSI, MACD, 일목균형표, 컵 앤 핸들 같은 수많은 전문 용어 앞에서 막막함을 느끼기 쉽습니다.
            &lsquo;50개 차트 알고리즘 백테스팅 확률 판독기&rsquo;는 <strong className="text-slate-900">종목 이름만 넣으면 3초 안에 과거 점수-주가 방향 일치율 성적표와 오늘의 랭킹을 먼저 확인하고, 원하는 분만 50종 알고리즘 상세 분석을 쉽게 뜯어볼 수 있는 교육·통계 참고용 웹앱</strong>입니다.
          </p>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-3 text-sm text-slate-600 leading-relaxed">
          <h2 className="text-base sm:text-lg font-bold text-amber-700">
            2. 핵심 기능 및 분석 방법론
          </h2>
          <ul className="space-y-2 list-disc list-inside">
            <li>
              <strong className="text-slate-900">50개 차트 알고리즘 점수 (0~100점):</strong> 추세·구조, 반전형·지속형 패턴, 캔들 모양, 평균선 지표, 과열 온도계, 거래량 등 50가지 차트 공식을 주린이도 이해할 수 있는 쉬운 0~100점 숫자로 풀어 제공합니다.
            </li>
            <li>
              <strong className="text-slate-900">가격 가정 테스트 (예시 시뮬레이션):</strong> 주가가 ±2%, ±5% 움직인다고 가정했을 때 50개 차트 공식 점수가 몇 점으로 재계산되는지 구체적인 예시 가격으로 보여줍니다.
            </li>
            <li>
              <strong className="text-slate-900">최대 10년 과거 방향 일치율 성적표:</strong> 미래 데이터를 절대 미리 보지 않고 과거 각 날짜의 점수를 계산한 뒤, 그 다음 주·한 달 뒤 실제 주가 움직임과 얼마나 자주 같았는지 투명한 통계로 보여줍니다.
            </li>
            <li>
              <strong className="text-slate-900">50종 차트 기법 백과사전:</strong> 모든 기법의 핵심 원리와 수치 해석법을 교과서형 백과사전으로 무료 제공합니다.
            </li>
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-3 text-sm text-slate-600 leading-relaxed">
          <h2 className="text-base sm:text-lg font-bold text-amber-700">
            3. 법적 고지 및 데이터 출처 안내
          </h2>
          <p>
            본 서비스는 국내 상장 종목의 공개 시세(일봉·주봉·월봉 OHLCV)를 바탕으로 기술적 지표를 계산해 제공하는 <strong className="text-slate-900">정보 제공 및 교육 목적</strong>의 플랫폼입니다.
            특정 종목에 대한 매수·매도 추천, 목표가 제시, 투자 자문 또는 유사투자자문 행위를 제공하지 않으며, 과거 통계 빈도는 미래 성과를 보장하지 않습니다.
          </p>
          <p className="text-xs text-slate-500">
            운영 및 서비스 관련 문의: <span className="font-mono text-slate-800">hwanwkd@naver.com</span>
          </p>
        </section>

        <footer className="flex flex-wrap gap-4 text-xs text-slate-500 pt-2">
          <Link href="/" className="hover:text-amber-700 underline">홈으로</Link>
          <Link href="/guides" className="hover:text-amber-700 underline">학습 가이드</Link>
          <Link href="/encyclopedia" className="hover:text-amber-700 underline">50종 기법 백과</Link>
          <Link href="/contact" className="hover:text-amber-700 underline">문의하기</Link>
          <Link href="/privacy" className="hover:text-amber-700 underline">개인정보처리방침</Link>
          <Link href="/terms" className="hover:text-amber-700 underline">이용약관 및 면책고지</Link>
        </footer>
      </div>
    </div>
  );
}
