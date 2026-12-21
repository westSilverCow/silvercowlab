import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description:
    "실버카우연구소(50개 차트 알고리즘 백테스팅 확률 판독기) 개인정보처리방침, Google Analytics(GA4), Google AdSense 쿠키 및 맞춤형 광고 거부 안내",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 sm:py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              개인정보처리방침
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
              1. 개인정보의 수집 항목 및 이용 목적
            </h2>
            <p>
              실버카우연구소(&lsquo;50개 차트 알고리즘 백테스팅 확률 판독기&rsquo;, 이하 &ldquo;본 서비스&rdquo;)는 회원가입이나 로그인 절차 없이 누구나 무료로 이용할 수 있으며, 일반 열람 시 성명·전화번호 등 직접적인 개인식별정보를 수집하지 않습니다.
            </p>
            <p>
              다만 이용자가{" "}
              <Link href="/contact" className="text-amber-700 underline font-medium">
                문의하기(/contact)
              </Link>{" "}
              페이지를 통해 자발적으로 문의를 접수하는 경우에 한해, 답변 안내 목적으로 이름(닉네임), 회신 이메일 주소, 문의 내용만 최소한으로 처리합니다. 해당 문의 처리는 스팸 방지 및 이메일 전달을 위해 외부 폼 처리 서비스(Web3Forms)를 거쳐 운영자 이메일로 전달되며, 답변 완료 또는 삭제 요청 시 지체 없이 파기합니다.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-700">
              2. 자동 수집 정보 · 쿠키(Cookie) · Google Analytics(GA4)
            </h2>
            <p>
              본 서비스는 콘텐츠 품질 개선, 장애 대응 및 트래픽 통계 분석을 위해 Cloudflare 네트워크 로그와 Google LLC의 웹 분석 도구(<strong>Google Analytics 4</strong>)를 사용합니다. 이 과정에서 브라우저 쿠키 및 비식별 접속 정보(방문 일시, 조회 페이지, 기기·브라우저 유형, 유입 경로 등)가 자동 처리될 수 있습니다.
            </p>
            <p>
              이용자는 웹 브라우저 설정에서 쿠키 저장을 거부하거나 삭제할 수 있으며,{" "}
              <a
                href="https://tools.google.com/dlpage/gaoptout"
                target="_blank"
                rel="noreferrer"
                className="text-amber-700 underline font-medium"
              >
                Google Analytics 차단 브라우저 부가기능
              </a>
              을 통해 분석 데이터 수집을 거부할 수도 있습니다.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-700">
              3. 제3자 광고 서비스(Google AdSense) 및 맞춤형 광고 안내
            </h2>
            <p>
              본 서비스는 무료 운영 유지를 위해 Google LLC가 제공하는 광고 서비스(<strong>Google AdSense</strong>)를 사용할 수 있습니다.
            </p>
            <ul className="list-disc list-inside space-y-1.5 text-slate-600">
              <li>
                Google을 포함한 제3자 공급업체는 광고 쿠키(예: DoubleClick 쿠키 등)를 사용하여 이용자의 본 웹사이트 및 다른 웹사이트 이전 방문 기록을 바탕으로 광고를 게재할 수 있습니다.
              </li>
              <li>
                Google의 광고 쿠키 사용으로 인해 Google 및 파트너사는 이용자의 관심사에 기반한 맞춤형 광고를 표시할 수 있습니다.
              </li>
              <li>
                이용자는{" "}
                <a
                  href="https://adssettings.google.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-amber-700 underline font-medium"
                >
                  Google 광고 설정(Ad Settings)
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
                를 방문하여 맞춤형 광고를 언제든지 거부(Opt-out)할 수 있습니다.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-700">
              4. 개인정보 보호 및 처리 위탁 안내
            </h2>
            <ul className="list-disc list-inside space-y-1 text-slate-600">
              <li><strong>호스팅 및 보안/CDN:</strong> Cloudflare, Inc.</li>
              <li><strong>웹 방문 통계 분석:</strong> Google LLC (Google Analytics 4)</li>
              <li><strong>광고 게재(승인 시):</strong> Google LLC (Google AdSense)</li>
              <li><strong>문의 메일 전달:</strong> Web3Forms</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-sm font-bold text-amber-700">
              5. 개인정보 보호 문의 및 변경 고지
            </h2>
            <p>
              개인정보 처리, 데이터 삭제 요청 또는 광고·쿠키 설정과 관련한 문의사항은 아래 연락처로 접수하실 수 있습니다. 본 방침이 개정될 경우 시행 전후 본 페이지 상단에 개정일을 표시하여 안내합니다.
            </p>
            <p className="font-mono text-slate-800">
              운영 주체: 실버카우연구소 · 이메일: hwanwkd@naver.com
            </p>
          </section>
        </div>

        <footer className="flex flex-wrap gap-4 text-xs text-slate-500 pt-2">
          <Link href="/" className="hover:text-amber-700 underline">홈으로</Link>
          <Link href="/about" className="hover:text-amber-700 underline">서비스 소개</Link>
          <Link href="/guides" className="hover:text-amber-700 underline">학습 가이드</Link>
          <Link href="/encyclopedia" className="hover:text-amber-700 underline">50종 백과사전</Link>
          <Link href="/contact" className="hover:text-amber-700 underline">문의하기</Link>
          <Link href="/terms" className="hover:text-amber-700 underline">이용약관 및 면책고지</Link>
        </footer>
      </div>
    </div>
  );
}
