import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

const GA_MEASUREMENT_ID = "G-DL2LJYNQQ7";
const ADSENSE_CLIENT_ID = "ca-pub-4843487788185893";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://silvercowlab.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "실버카우연구소",
  title: {
    default:
      "50개 차트 알고리즘 백테스팅 확률 판독기 | 실버카우연구소 방향 일치율 · 오늘의 랭킹",
    template: "%s | 실버카우연구소",
  },
  description:
    "종목을 입력하면 3초 만에 과거 10년 점수-주가 방향 일치율과 오늘의 랭킹을 확인하고, 50개 차트 알고리즘 원리와 상세 분석까지 한눈에 살펴보는 교육·통계 참고용 판독기",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: "/apple-icon.png",
  },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "실버카우연구소",
    title: "50개 차트 알고리즘 백테스팅 확률 판독기 | 실버카우연구소",
    description:
      "3초 초간편 과거 점수-주가 일치율 성적표, 오늘의 랭킹, 50종 차트 알고리즘 백과사전 및 입문 가이드",
  },
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    other: {
      "naver-site-verification": "70170c073a5fc14f8b3107dd071efad876639045",
      "google-adsense-account": ADSENSE_CLIENT_ID,
    },
  },
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "실버카우연구소",
  alternateName: ["실버카우 연구소", "SilverCow Lab", "silvercowlab"],
  url: `${SITE_URL.replace(/\/$/, "")}/`,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <head>
        <script
          async
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT_ID}`}
          crossOrigin="anonymous"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
      </head>
      <body className="min-h-full bg-slate-50 text-slate-900 flex flex-col font-sans">
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
          strategy="afterInteractive"
        />
        <Script id="google-tag-init" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${GA_MEASUREMENT_ID}');`}
        </Script>
        {children}
      </body>
    </html>
  );
}
