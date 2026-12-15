import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description: "50개 차트 알고리즘 백테스팅 확률 판독기 개인정보처리방침 및 쿠키·광고 안내",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 sm:py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">개인정보처리방침</h1>
            <p className="text-xs text-slate-500 mt-1">
              시행일: 2026년 12월 5일 · 50개 차트 알고리즘 백테스팅 확률 판독기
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
              1. 개인정보의 수집 및 이용 목적
            </h2>
            <p>
              50개 차트 알고리즘 백테스팅 확률 판독기(이하 &ldquo;본 서비스&rdquo;)는 회원가입이나 로그인 절차 없이 누구나 자유롭게 이용할 수 있습니다. 단, 이용자가 문의하기 페이지(/contact)를 통해 자발적으로 문의를 접수하는 경우에 한해 답변 안내 목적의 이름(닉네임), 회신 이메일, 문의 내용만 최소한으로 보관·처리하며 답변 완료 또는 삭제 요청 시 지체 없이 파기합니다.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-700">
              2. 자동 수집 정보 및 쿠키(Cookie) 사용 안내
            </h2>
            <p>
              서비스 품질 개선 및 트래픽 분석, 광고 제공을 위해 브라우저 쿠키나 접속 로그(방문 일시, 브라우저 유형, 조회 화면 등 비식별 통계 정보)가 처리될 수 있습니다. 이용자는 브라우저 설정을 통해 쿠키 저장을 거부하거나 삭제할 수 있습니다.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-700">
              3. 제3자 광고 서비스(Google AdSense) 및 맞춤형 광고 안내
            </h2>
            <p>
              본 서비스는 운영을 위해 Google LLC가 제공하는 광고 서비스(Google AdSense)를 게재할 수 있습니다.
            </p>
            <ul className="list-disc list-inside space-y-1 text-slate-600">
              <li>
                Google을 포함한 제3자 공급업체는 쿠키를 사용하여 이용자의 본 웹사이트 및 다른 웹사이트 이전 방문 기록을 바탕으로 광고를 게재할 수 있습니다.
              </li>
              <li>
                Google의 광고 쿠키 사용으로 인해 이용자의 관심사에 기반한 맞춤형 광고가 표시될 수 있습니다.
              </li>
              <li>
                이용자는{" "}
                <a
                  href="https://www.google.com/settings/ads"
                  target="_blank"
                  rel="noreferrer"
                  className="text-amber-700 underline font-medium"
                >
                  Google 광고 설정(Ads Settings)
                </a>{" "}
                또는{" "}
                <a
                  href="https://www.aboutads.info/choices/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-amber-700 underline font-medium"
                >
                  aboutads.info
                </a>
                를 방문하여 맞춤형 광고 사용을 언제든지 거부(Opt-out)할 수 있습니다.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-700">
              4. 개인정보 보호 문의처
            </h2>
            <p>
              개인정보 처리 또는 광고·쿠키 설정과 관련한 문의사항은 아래 연락처로 접수하실 수 있습니다.
            </p>
            <p className="font-mono text-slate-800">
              이메일: hwanwkd@naver.com
            </p>
          </section>
        </div>

        <footer className="flex flex-wrap gap-4 text-xs text-slate-500 pt-2">
          <Link href="/" className="hover:text-amber-700 underline">홈으로</Link>
          <Link href="/about" className="hover:text-amber-700 underline">서비스 소개</Link>
          <Link href="/terms" className="hover:text-amber-700 underline">이용약관 및 면책고지</Link>
        </footer>
      </div>
    </div>
  );
}
