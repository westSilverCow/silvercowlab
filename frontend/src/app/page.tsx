import type { Metadata } from "next";
import HomeClient from "@/components/HomeClient";
import HomeEducationHub from "@/components/HomeEducationHub";
import { loadStaticStockPageData } from "@/lib/staticStockLoader";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const {
    initialOhlcv,
    initialAnalysis,
    initialBacktest,
    initialFundamentals,
    initialHighlights,
  } = await loadStaticStockPageData("005930");

  return (
    <HomeClient
      initialTicker="005930"
      initialOhlcv={initialOhlcv}
      initialAnalysis={initialAnalysis}
      initialBacktest={initialBacktest}
      initialFundamentals={initialFundamentals}
      initialHighlights={initialHighlights}
      educationHub={<HomeEducationHub highlights={initialHighlights} />}
    />
  );
}
