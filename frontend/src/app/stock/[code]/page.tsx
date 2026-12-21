import type { Metadata } from "next";
import { notFound } from "next/navigation";
import HomeClient from "@/components/HomeClient";
import {
  getTopSeoStockCodes,
  loadStaticStockPageData,
} from "@/lib/staticStockLoader";

export async function generateStaticParams() {
  const codes = await getTopSeoStockCodes(300);
  if (codes.length === 0) {
    return [{ code: "005930" }];
  }
  return codes.map((code) => ({ code }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  if (!/^\d{6}$/.test(code)) {
    return { title: "종목 차트 분석" };
  }
  const { initialAnalysis } = await loadStaticStockPageData(code);
  const stockName = initialAnalysis?.stock.name;
  const market = initialAnalysis?.stock.market || "KRX";

  if (!stockName) {
    return {
      title: `${code} 차트 분석 · 50종 기술지표 백테스트`,
      description: `${code} 종목의 50종 차트 기술적 지표 점수와 과거 방향 일치율 통계를 확인해보세요. 교육·통계 참고용 데이터입니다.`,
      alternates: { canonical: `/stock/${code}` },
      robots: { index: false, follow: true },
    };
  }

  return {
    title: `${stockName}(${code}) 차트 분석 · 50종 지표 백테스트`,
    description: `${market} ${stockName}(${code}) 일봉·주봉 차트, 50개 기술적 지표 종합 점수, 지지·저항선 및 과거 방향 일치율 통계를 무료로 조회합니다. (교육·통계 참고용)`,
    alternates: { canonical: `/stock/${code}` },
    robots: { index: false, follow: true },
    openGraph: {
      title: `${stockName}(${code}) 차트 분석 · 50종 백테스팅 확률 판독기`,
      description: `${stockName}(${code})의 50종 차트 알고리즘 점수와 과거 통계 기반 방향 일치율을 확인하세요.`,
      url: `/stock/${code}`,
    },
  };
}

export default async function StockDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  if (!/^\d{6}$/.test(code)) {
    notFound();
  }

  const {
    initialOhlcv,
    initialAnalysis,
    initialBacktest,
    initialFundamentals,
    initialHighlights,
  } = await loadStaticStockPageData(code);

  return (
    <HomeClient
      initialTicker={code}
      initialOhlcv={initialOhlcv}
      initialAnalysis={initialAnalysis}
      initialBacktest={initialBacktest}
      initialFundamentals={initialFundamentals}
      initialHighlights={initialHighlights}
    />
  );
}
