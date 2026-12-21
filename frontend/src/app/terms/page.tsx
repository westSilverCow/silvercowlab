import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "이용약관 및 면책고지",
  description:
    "실버카우연구소(50개 차트 알고리즘 백테스팅 확률 판독기) 이용약관, 교육 목적 고지, 투자 면책 조항 및 외부 광고 안내",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 sm:py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              이용약관 및 면책고지
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              최종 개정일: 2026년 12월 21일 · 운영 주체: 실버카우연구소 (silvercowlab.com)
            </p>
          </div>
          <Link
            href="/"
            className="px-3.5 sm:px-4 py-2 rounded-xl text-xs font-semibold bg-amber-500 text-white hover:bg-amber-600 transition shrink-0 shadow-xs"
          >
            분석기로 돌아가기
          </Link>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5 text-xs sm:text-sm text-slate-600 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-700">
              1. 서비스의 목적 및 성격
            </h2>
            <p>
              실버카우연구소(&lsquo;50개 차트 알고리즘 백테스팅 확률 판독기&rsquo;)가 제공하는 50개 차트 알고리즘 점수, 기법별 해설, 가격 가정 테스트, 과거 10년 백테스팅 통계, 50종 백과사전 및 학습 가이드 20선은 공개된 시장 가격·거래량·재무 데이터를 바탕으로 제작한 <strong>순수 교육·학습·통계 참고 자료</strong>입니다.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-700">
              2. 투자 권유 아님 및 법적 면책 조항
            </h2>
            <ul className="list-disc list-inside space-y-1.5">
              <li>
                본 서비스는 특정 금융투자상품의 매수·매도 권유, 목표가 제시, 투자 자문 또는 유사투자자문 서비스를 제공하지 않습니다.
              </li>
              <li>
                과거 방향 일치율(점수↑ 상승·점수↓ 하락 비율), 과거 평균 수익·변동 등의 통계는 지나간 데이터 집계치일 뿐이며 미래 주가나 수익을 예측하거나 보장하지 않습니다.
              </li>
              <li>
                외부 시세·재무 데이터의 지연, 누락, 정정 또는 계산 오차로 발생할 수 있는 결과에 대해 본 서비스는 법적 책임을 지지 않으며, 모든 투자 판단과 최종 책임은 이용자 본인에게 있습니다.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-700">
              3. 외부 링크 및 광고 콘텐츠 안내
            </h2>
            <p>
              본 서비스 내에는 데이터 출처(TradingView 등) 링크 또는 제3자 광고 서비스(Google AdSense 등)가 표시될 수 있습니다. 외부 사이트나 광고를 통해 제공되는 상품·서비스의 내용 및 거래에 대해서는 해당 제공자가 책임을 지며, 본 서비스는 이에 대한 보증 책임을 지지 않습니다.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-700">
              4. 지식재산권 및 문의처
            </h2>
            <p>
              본 서비스에 수록된 UI, 백과사전 정리 텍스트, 학습 가이드 칼럼 및 마스코트 이미지의 무단 복제·자동 수집(스크래핑)·상업적 재배포를 금지합니다. 콘텐츠 오류 제보 및 이용 문의는{" "}
              <Link href="/contact" className="text-amber-700 underline font-medium">
                문의하기 페이지
              </Link>{" "}
              또는 이메일(<span className="font-mono text-slate-800">hwanwkd@naver.com</span>)로 접수해 주세요.
            </p>
          </section>
        </div>

        <footer className="flex flex-wrap gap-4 text-xs text-slate-500 pt-2">
          <Link href="/" className="hover:text-amber-700 underline">홈으로</Link>
          <Link href="/about" className="hover:text-amber-700 underline">서비스 소개</Link>
          <Link href="/guides" className="hover:text-amber-700 underline">학습 가이드</Link>
          <Link href="/encyclopedia" className="hover:text-amber-700 underline">50종 백과사전</Link>
          <Link href="/contact" className="hover:text-amber-700 underline">문의하기</Link>
          <Link href="/privacy" className="hover:text-amber-700 underline">개인정보처리방침</Link>
        </footer>
      </div>
    </div>
  );
}
