import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type {
  AnalysisReportResponse,
  BacktestBucketStats,
  BacktestReportResponse,
  FundamentalsResponse,
  StockOHLCVResponse,
  TodayHighlightsResponse,
} from "@/lib/api";

type StaticStockTuple = [string, number, number, number, number, number];

interface StaticStockBundle {
  c: StaticStockTuple[];
  a: AnalysisReportResponse;
  b: BacktestReportResponse;
  f?: FundamentalsResponse | null;
}

export interface StaticStockPageData {
  initialOhlcv: StockOHLCVResponse | null;
  initialAnalysis: AnalysisReportResponse | null;
  initialBacktest: BacktestReportResponse | null;
  initialFundamentals: FundamentalsResponse | null;
  initialHighlights: TodayHighlightsResponse | null;
}

async function readJsonSafe<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await readFile(filePath, "utf-8");
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function getExportedStockCodes(): Promise<string[]> {
  try {
    const stocksDir = path.join(process.cwd(), "public", "data", "stocks");
    const entries = await readdir(stocksDir);
    return entries
      .filter((name) => /^\d{6}\.json$/.test(name))
      .map((name) => name.slice(0, 6))
      .sort();
  } catch {
    return [];
  }
}

export async function loadStaticStockPageData(
  code = "005930"
): Promise<StaticStockPageData> {
  const safeCode = /^\d{6}$/.test(code) ? code : "005930";
  const dataDir = path.join(process.cwd(), "public", "data");

  const [bundle, highlights, baseline] = await Promise.all([
    readJsonSafe<StaticStockBundle>(
      path.join(dataDir, "stocks", `${safeCode}.json`)
    ),
    readJsonSafe<TodayHighlightsResponse>(
      path.join(dataDir, "today_highlights.json")
    ),
    readJsonSafe<{
      buckets: BacktestBucketStats[];
      universe_count: number;
      updated_at?: string | null;
    }>(path.join(dataDir, "market_baseline.json")),
  ]);

  let initialOhlcv: StockOHLCVResponse | null = null;
  let initialAnalysis: AnalysisReportResponse | null = null;
  let initialBacktest: BacktestReportResponse | null = null;
  let initialFundamentals: FundamentalsResponse | null = null;

  if (bundle) {
    const candles = (bundle.c || []).map(
      ([time, open, high, low, close, volume]) => ({
        time,
        open,
        high,
        low,
        close,
        volume,
      })
    );
    initialOhlcv = {
      stock: bundle.a.stock,
      timeframe: "D",
      count: candles.length,
      candles,
      source: "GitHub Actions Daily Cache (KRX/FDR)",
      cached: true,
    };
    initialAnalysis = bundle.a;
    initialBacktest = {
      ...bundle.b,
      ticker: bundle.b.ticker || bundle.a.stock.code,
      name: bundle.b.name || bundle.a.stock.name,
      timeframe: bundle.b.timeframe || "D",
      style: bundle.b.style || "overall",
      market_baseline_buckets:
        bundle.b.market_baseline_buckets?.length > 0
          ? bundle.b.market_baseline_buckets
          : baseline?.buckets || [],
      market_baseline_universe_size:
        bundle.b.market_baseline_universe_size || baseline?.universe_count || 0,
      market_baseline_updated_at:
        bundle.b.market_baseline_updated_at || baseline?.updated_at || null,
    };
    initialFundamentals = bundle.f || null;
  }

  return {
    initialOhlcv,
    initialAnalysis,
    initialBacktest,
    initialFundamentals,
    initialHighlights: highlights,
  };
}
