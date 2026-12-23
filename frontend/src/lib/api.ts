export type Timeframe = "D" | "W" | "M";
export type TradingStyle = "overall" | "scalp" | "swing" | "long";
export type TechniqueStatus = "bullish" | "neutral" | "bearish" | "na";

export interface StockInfo {
  code: string;
  name: string;
  market: string;
  close?: number | null;
  change_ratio?: number | null;
  marcap?: number | null;
}

export interface CandleBar {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface StockOHLCVResponse {
  stock: StockInfo;
  timeframe: Timeframe;
  count: number;
  candles: CandleBar[];
  source: string;
  cached: boolean;
}

export interface TechniqueResult {
  id: string;
  name: string;
  category: string;
  category_key: string;
  score: number | null;
  status: TechniqueStatus;
  signal_label: string;
  summary_easy: string;
  up_condition: string;
  down_condition: string;
  metrics: Record<string, unknown>;
}

export interface CategorySummary {
  key: string;
  name: string;
  score: number | null;
  active_count: number;
  total_count: number;
  easy_comment: string;
}

export interface WhatIfScenario {
  label: string;
  target_price: number;
  price_change_pct: number;
  volume_multiplier: number;
  projected_score: number;
  score_delta: number;
  explanation: string;
}

export interface OverlayPoint {
  time: string;
  value: number;
}

export interface AnalysisReportResponse {
  stock: StockInfo;
  timeframe: Timeframe;
  style: TradingStyle;
  as_of: string;
  latest_close: number;
  overall_score: number;
  style_scores: Record<string, number>;
  style_reasons?: Record<string, string>;
  regime_tag: string;
  easy_headline: string;
  bullish_factors: string[];
  risk_factors: string[];
  what_if_scenarios: WhatIfScenario[];
  categories: CategorySummary[];
  techniques: TechniqueResult[];
  overlays: Record<string, OverlayPoint[]>;
  key_levels: Record<string, number>;
}

export type DirectionMatch = "hit" | "miss" | "neutral";

export interface ScoreHistoryPoint {
  time: string;
  close: number;
  overall_score: number;
  scalp_score: number;
  swing_score: number;
  long_score: number;
  next_week_return_pct?: number | null;
  next_week_close?: number | null;
  next_week_date?: string | null;
  direction_match?: DirectionMatch | null;
}

export interface DirectionAccuracySummary {
  total_judged: number;
  hit_count: number;
  miss_count: number;
  neutral_count: number;
  hit_rate: number;
  bullish_total: number;
  bullish_hit: number;
  bullish_rate: number;
  bearish_total: number;
  bearish_hit: number;
  bearish_rate: number;
  bull_cutoff: number;
  bear_cutoff: number;
  verdict_label: string;
  rule_text: string;
}

export interface BacktestBucketStats {
  bucket_label: string;
  min_score: number;
  max_score: number;
  sample_count: number;
  win_rate_5: number;
  avg_return_5: number;
  win_rate_20: number;
  avg_return_20: number;
  win_rate_60: number;
  avg_return_60: number;
  avg_mdd_20: number;
}

export interface TrendStats {
  label: string;
  sample_count: number;
  win_rate_20: number;
  avg_return_20: number;
}

export interface TechniqueAccuracyRank {
  rank: number;
  id: string;
  name: string;
  category: string;
  category_key: string;
  total_judged: number;
  hit_count: number;
  miss_count: number;
  neutral_count: number;
  na_count: number;
  hit_rate: number;
  reliability_score: number;
  bullish_total: number;
  bullish_hit: number;
  avg_bull_return?: number | null;
  bearish_total: number;
  bearish_hit: number;
  avg_bear_return?: number | null;
  current_score?: number | null;
  current_status: TechniqueStatus;
  current_signal_label: string;
}

export interface CheckpointDetail {
  label: string;
  date?: string | null;
  close?: number | null;
  score?: number | null;
  delta_from_prev?: number | null;
  next_week_return_pct?: number | null;
  next_week_close?: number | null;
  next_week_date?: string | null;
  direction_match?: DirectionMatch | null;
  summary_easy: string;
  reasons: string[];
}

export interface BacktestReportResponse {
  ticker: string;
  name: string;
  timeframe: Timeframe;
  style: TradingStyle;
  current_score: number;
  score_trend_summary: string;
  recent_checkpoints: Record<string, number | null>;
  checkpoint_details?: CheckpointDetail[];
  score_history: ScoreHistoryPoint[];
  stock_buckets: BacktestBucketStats[];
  stock_trend_stats: TrendStats[];
  current_bucket_insight: string;
  market_baseline_buckets: BacktestBucketStats[];
  market_baseline_universe_size: number;
  market_baseline_updated_at?: string | null;
  accuracy_summary?: DirectionAccuracySummary | null;
  technique_rankings?: TechniqueAccuracyRank[];
}

export interface CustomAnalyzeResponse {
  stock: StockInfo;
  timeframe: Timeframe;
  selected_count: number;
  active_count: number;
  custom_score: number;
  easy_summary: string;
  selected_techniques: TechniqueResult[];
  score_history: ScoreHistoryPoint[];
  custom_buckets: BacktestBucketStats[];
  current_bucket_insight: string;
  accuracy_summary?: DirectionAccuracySummary | null;
}

export interface LeaderboardEntry {
  rank: number;
  code: string;
  name: string;
  market: string;
  close: number;
  technique_score: number;
  overall_score: number;
  signal_label: string;
  summary_easy: string;
}

export interface LeaderboardResponse {
  technique_id: string;
  technique_name: string;
  category: string;
  universe_count: number;
  matched_count: number;
  updated_at?: string | null;
  entries: LeaderboardEntry[];
}

export interface MarketScanStatusResponse {
  universe_count: number;
  updated_at?: string | null;
  baseline_samples: number;
  ready: boolean;
}

export interface MarketTechniqueReliability {
  rank: number;
  id: string;
  name: string;
  category: string;
  total_judged: number;
  hit_count: number;
  miss_count: number;
  hit_rate: number;
  reliability_score: number;
  avg_bull_return?: number | null;
  avg_bear_return?: number | null;
}

export interface MatchedReliableTechnique {
  id: string;
  name: string;
  rank: number;
  reliability_score: number;
  hit_rate: number;
  stock_score: number;
  signal_label: string;
}

export interface HighReliabilityStockEntry {
  rank: number;
  code: string;
  name: string;
  market: string;
  close: number;
  overall_score: number;
  matched_count: number;
  total_trusted: number;
  avg_trusted_score: number;
  matched_techniques: MatchedReliableTechnique[];
}

export type MarketCode = "KOSPI" | "KOSDAQ";

export interface HighReliabilityStocksResponse {
  market: MarketCode;
  ready: boolean;
  updated_at?: string | null;
  universe_count: number;
  total_listed: number;
  direction: "bullish" | "bearish";
  top_k: number;
  trusted_techniques: MarketTechniqueReliability[];
  selected_technique_ids: string[];
  stocks: HighReliabilityStockEntry[];
}

export interface MarketScanJobStatus {
  market: MarketCode;
  status: "idle" | "running" | "done" | "error";
  processed: number;
  total: number;
  succeeded: number;
  elapsed_sec: number;
  ready: boolean;
  universe_count: number;
  total_listed: number;
  updated_at?: string | null;
  error?: string | null;
}

export interface AutoBatchStatus {
  enabled: boolean;
  running: boolean;
  current_step?: string | null;
  schedule_label: string;
  next_run_at: string;
  last_batch_at?: string | null;
  last_batch_status?: string | null;
  last_batch_summary?: string | null;
  cache_ttl_minutes: number;
}

export interface WellFittingTechniqueOption {
  id: string;
  name: string;
  category: string;
  rank: number;
  hit_rate: number;
  reliability_score: number;
  max_hit_count: number;
}

export interface WellFittingCompanyEntry {
  rank: number;
  code: string;
  name: string;
  market: string;
  close: number;
  overall_score: number;
  hit_count: number;
  total_judged: number;
  miss_count: number;
  hit_rate: number;
  reliability_score: number;
  bull_hit: number;
  bull_total: number;
  bear_hit: number;
  bear_total: number;
  current_score?: number | null;
  current_signal_label: string;
}

export interface WellFittingStocksResponse {
  market: MarketCode;
  ready: boolean;
  has_per_stock_perf: boolean;
  updated_at?: string | null;
  universe_count: number;
  total_listed: number;
  technique_id: string;
  technique_name: string;
  technique_category: string;
  eval_checkpoints_count: number;
  sort_by: "hits" | "rate" | "reliability";
  signal_filter: "all" | "bullish" | "bearish";
  techniques_catalog: WellFittingTechniqueOption[];
  entries: WellFittingCompanyEntry[];
}

export interface DailyVisitorCount {
  date: string;
  visitors: number;
}

export interface VisitorStatsResponse {
  today_visitors: number;
  total_visitors: number;
  today_pageviews: number;
  total_pageviews: number;
  recent_7_days: DailyVisitorCount[];
}

export interface ContactSubmitResponse {
  ok: boolean;
  id: number;
  message: string;
}

export interface TodayHighlightStock {
  rank: number;
  code: string;
  name: string;
  market: string;
  close: number;
  overall_score: number;
  hit_rate?: number | null;
  hit_count?: number | null;
  total_judged?: number | null;
  best_tech_name?: string | null;
  best_tech_rate?: number | null;
}

export interface TodayHighlightsResponse {
  updated_at?: string | null;
  kospi_count: number;
  kosdaq_count: number;
  top_overall_stocks: TodayHighlightStock[];
  top_hit_stocks: TodayHighlightStock[];
  popular_stocks: StockInfo[];
}

export interface FinancialPeriodColumn {
  key: string;
  title: string;
  is_consensus: boolean;
}

export interface FinancialRowItem {
  label: string;
  unit: string;
  values: Record<string, number | null>;
}

export interface PeerCompanyItem {
  code: string;
  name: string;
  market: string;
  close?: number | null;
  change_ratio?: number | null;
}

export interface ShareholderItem {
  name: string;
  shares?: number | null;
  ratio: number;
}

export interface FundamentalsResponse {
  stock: StockInfo;
  has_financials: boolean;
  market_cap_text?: string | null;
  foreign_rate?: string | null;
  high_52w?: number | null;
  low_52w?: number | null;
  current_price?: number | null;
  per?: number | null;
  cns_per?: number | null;
  pbr?: number | null;
  eps?: number | null;
  bps?: number | null;
  roe?: number | null;
  debt_ratio?: number | null;
  reserve_ratio?: number | null;
  operating_margin?: number | null;
  dividend_yield?: number | null;
  dividend_per_share?: number | null;
  company_summary: string[];
  shareholders: ShareholderItem[];
  ownership_summary?: string | null;
  beginner_health_score: number;
  beginner_health_label: string;
  beginner_verdict: string;
  beginner_tips: string[];
  annual_periods: FinancialPeriodColumn[];
  annual_rows: FinancialRowItem[];
  quarter_periods: FinancialPeriodColumn[];
  quarter_rows: FinancialRowItem[];
  peers: PeerCompanyItem[];
  updated_at?: string | null;
  cached: boolean;
}

export interface StaticStockIndexEntry extends StockInfo {
  overall_score?: number | null;
  hit_rate?: number | null;
  hit_count?: number | null;
  total_judged?: number | null;
  best_tech_name?: string | null;
  has_detail?: boolean;
}

export interface CompareStockItem {
  stock: StockInfo;
  latest_close: number;
  overall_score: number;
  style_scores: Record<string, number>;
  regime_tag: string;
  easy_headline: string;
  score_delta_4w?: number | null;
  recent_checkpoints: Record<string, number | null>;
  win_rate_20?: number | null;
  avg_return_20?: number | null;
  sample_count: number;
  categories: CategorySummary[];
}

export interface CompareResponse {
  timeframe: Timeframe;
  style: TradingStyle;
  items: CompareStockItem[];
}

export const IS_STATIC_MODE =
  process.env.NEXT_PUBLIC_STATIC_MODE === "true";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

export type StaticStockTuple = [string, number, number, number, number, number];

export interface StaticStockBundle {
  c: StaticStockTuple[];
  a: AnalysisReportResponse;
  b: BacktestReportResponse;
  f?: FundamentalsResponse | null;
  ov?: Record<string, (number | null)[]>;
}

export function hydrateStaticOverlays(
  candles: StaticStockTuple[],
  rawOverlays?: Record<string, OverlayPoint[]>,
  compactOv?: Record<string, (number | null)[]>
): Record<string, OverlayPoint[]> {
  const result: Record<string, OverlayPoint[]> = { ...(rawOverlays || {}) };
  if (!compactOv || !candles || candles.length === 0) {
    return result;
  }
  for (const [key, series] of Object.entries(compactOv)) {
    if (!Array.isArray(series) || series.length === 0) continue;
    const takeLen = Math.min(series.length, candles.length);
    const candleOffset = candles.length - takeLen;
    const seriesOffset = series.length - takeLen;
    const pts: OverlayPoint[] = [];
    for (let i = 0; i < takeLen; i++) {
      const val = series[seriesOffset + i];
      if (val !== null && val !== undefined && Number.isFinite(val)) {
        pts.push({ time: candles[candleOffset + i][0], value: val });
      }
    }
    if (pts.length > 0) {
      result[key] = pts;
    }
  }
  return result;
}

const staticJsonCache = new Map<string, Promise<unknown>>();

async function fetchStaticJson<T>(path: string): Promise<T> {
  if (!staticJsonCache.has(path)) {
    const p = fetch(path).then(async (res) => {
      if (!res.ok) {
        staticJsonCache.delete(path);
        throw new Error(`정적 데이터를 불러오지 못했습니다. (${path})`);
      }
      return res.json();
    });
    staticJsonCache.set(path, p);
  }
  return staticJsonCache.get(path) as Promise<T>;
}

async function fetchStaticIndex(): Promise<StaticStockIndexEntry[]> {
  return fetchStaticJson<StaticStockIndexEntry[]>("/data/stocks_index.json");
}

function tuplesToCandles(rows: StaticStockTuple[]): CandleBar[] {
  return rows.map(([time, open, high, low, close, volume]) => ({
    time,
    open,
    high,
    low,
    close,
    volume,
  }));
}

function resampleCandles(daily: CandleBar[], timeframe: Timeframe): CandleBar[] {
  if (timeframe === "D" || daily.length === 0) return daily;
  const groups = new Map<string, CandleBar[]>();
  for (const bar of daily) {
    let key: string;
    if (timeframe === "M") {
      key = bar.time.slice(0, 7);
    } else {
      const dt = new Date(`${bar.time}T00:00:00Z`);
      const day = dt.getUTCDay() || 7;
      dt.setUTCDate(dt.getUTCDate() + 4 - day);
      const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
      const weekNo = Math.ceil(
        ((dt.getTime() - yearStart.getTime()) / 86400000 + 1) / 7
      );
      key = `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
    }
    const list = groups.get(key);
    if (list) list.push(bar);
    else groups.set(key, [bar]);
  }
  const out: CandleBar[] = [];
  for (const bars of groups.values()) {
    const first = bars[0];
    const last = bars[bars.length - 1];
    let high = -Infinity;
    let low = Infinity;
    let volume = 0;
    for (const b of bars) {
      if (b.high > high) high = b.high;
      if (b.low < low) low = b.low;
      volume += b.volume;
    }
    out.push({
      time: last.time,
      open: first.open,
      high,
      low,
      close: last.close,
      volume,
    });
  }
  return out;
}

async function fetchStaticStockBundle(code: string): Promise<StaticStockBundle> {
  const padded = code.trim().padStart(6, "0");
  try {
    const rawBundle = await fetchStaticJson<StaticStockBundle>(
      `/data/stocks/${padded}.json`
    );
    if (rawBundle.ov && Object.keys(rawBundle.ov).length > 0) {
      return {
        ...rawBundle,
        a: {
          ...rawBundle.a,
          overlays: hydrateStaticOverlays(
            rawBundle.c,
            rawBundle.a.overlays,
            rawBundle.ov
          ),
        },
      };
    }
    return rawBundle;
  } catch {
    const idx = await fetchStaticIndex();
    const found = idx.find((s) => s.code === padded);
    if (!found) {
      throw new Error(`종목(${padded}) 데이터를 찾을 수 없습니다.`);
    }
    const score = Number(found.overall_score ?? 50);
    const close = Number(found.close ?? 0);
    const hitCount = Number(found.hit_count ?? 0);
    const totalJudged = Number(found.total_judged ?? 0);
    const hitRate = Number(found.hit_rate ?? 0);
    const todayStr = new Date().toISOString().slice(0, 10);
    const fallbackReport: AnalysisReportResponse = {
      stock: found,
      timeframe: "D",
      style: "overall",
      as_of: todayStr,
      latest_close: close,
      overall_score: score,
      style_scores: { overall: score, scalp: score, swing: score, long: score },
      style_reasons: {
        overall:
          "신규 상장 등으로 거래일 데이터가 부족(40거래일 미만)하거나 장 마감 배치 집계 대기 중인 종목입니다. 데이터가 쌓이면 상세 10년 차트·50종 카드 분석이 자동으로 열립니다.",
      },
      regime_tag: score >= 60 ? "긍정 우세 (요약)" : score < 45 ? "약세 주의 (요약)" : "중립 구간 (요약)",
      easy_headline: `${found.name}의 요약 차트 점수는 ${score.toFixed(1)}점이며, ${found.best_tech_name ? `대표 기법(${found.best_tech_name}) 과거 일치율은 ${hitRate.toFixed(1)}%입니다.` : "거래일 데이터(40일 이상)가 쌓인 뒤 장 마감 배치에서 집계됩니다."}`,
      bullish_factors: [],
      risk_factors: [],
      what_if_scenarios: [],
      categories: [],
      techniques: [],
      overlays: {},
      key_levels: {},
    };
    const fallbackBacktest: BacktestReportResponse = {
      ticker: found.code,
      name: found.name,
      timeframe: "D",
      style: "overall",
      current_score: score,
      score_trend_summary:
        "신규 상장 등으로 거래일 데이터가 부족(40거래일 미만)하거나 배치 집계 대기 중인 종목입니다. 데이터가 쌓이면 10년 차트·50종 1~50위 분석이 자동으로 제공됩니다.",
      recent_checkpoints: {},
      checkpoint_details: [],
      score_history: [],
      stock_buckets: [],
      stock_trend_stats: [],
      current_bucket_insight:
        found.best_tech_name && totalJudged > 0
          ? `${found.best_tech_name} 기준 최근 2년 ${totalJudged}회 중 ${hitCount}회 방향 일치 (${hitRate.toFixed(1)}%)`
          : "거래일 데이터가 부족(40거래일 미만)하거나 배치 집계 대기 중이라 과거 백테스팅 통계를 아직 계산할 수 없습니다.",
      market_baseline_buckets: [],
      market_baseline_universe_size: 0,
      accuracy_summary:
        totalJudged > 0
          ? {
              total_judged: totalJudged,
              hit_count: hitCount,
              miss_count: Math.max(0, totalJudged - hitCount),
              neutral_count: 0,
              hit_rate: hitRate,
              bullish_total: totalJudged,
              bullish_hit: hitCount,
              bullish_rate: hitRate,
              bearish_total: 0,
              bearish_hit: 0,
              bearish_rate: 0,
              bull_cutoff: 60,
              bear_cutoff: 45,
              verdict_label: "요약 성적표",
              rule_text: "대표 기법 최근 2년 사후 방향 일치 요약",
            }
          : null,
      technique_rankings: [],
    };
    return { c: [], a: fallbackReport, b: fallbackBacktest };
  }
}

export async function searchStocks(
  query: string,
  limit = 15
): Promise<StockInfo[]> {
  if (IS_STATIC_MODE) {
    const listing = await fetchStaticIndex();
    const q = query.trim().toLowerCase();
    if (!q) {
      const detailed = listing.filter((s) => s.has_detail);
      return (detailed.length > 0 ? detailed : listing).slice(0, limit);
    }
    const exact: StaticStockIndexEntry[] = [];
    const prefix: StaticStockIndexEntry[] = [];
    const contains: StaticStockIndexEntry[] = [];
    for (const item of listing) {
      const cl = item.code.toLowerCase();
      const nl = item.name.toLowerCase();
      if (q === cl || q === nl) exact.push(item);
      else if (cl.startsWith(q) || nl.startsWith(q)) prefix.push(item);
      else if (nl.includes(q) || cl.includes(q)) contains.push(item);
    }
    const prioritize = (arr: StaticStockIndexEntry[]) =>
      [...arr].sort((a, b) => (b.has_detail ? 1 : 0) - (a.has_detail ? 1 : 0));
    return [
      ...prioritize(exact),
      ...prioritize(prefix),
      ...prioritize(contains),
    ].slice(0, limit);
  }

  const params = new URLSearchParams({ q: query, limit: String(limit) });
  const res = await fetch(`${API_BASE}/api/stocks/search?${params.toString()}`);
  if (!res.ok) throw new Error("종목 검색에 실패했습니다.");
  return res.json();
}

export async function fetchStockOHLCV(
  ticker: string,
  timeframe: Timeframe,
  years = 3
): Promise<StockOHLCVResponse> {
  if (IS_STATIC_MODE) {
    const bundle = await fetchStaticStockBundle(ticker);
    const daily = tuplesToCandles(bundle.c);
    const bars = resampleCandles(daily, timeframe);
    return {
      stock: bundle.a.stock,
      timeframe,
      count: bars.length,
      candles: bars,
      source: "GitHub Actions Daily Cache (KRX/FDR)",
      cached: true,
    };
  }

  const params = new URLSearchParams({ timeframe, years: String(years) });
  const res = await fetch(
    `${API_BASE}/api/stocks/${encodeURIComponent(ticker)}/ohlcv?${params.toString()}`
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "차트 데이터를 불러오지 못했습니다.");
  }
  return res.json();
}

export async function fetchStockAnalysis(
  ticker: string,
  timeframe: Timeframe,
  style: TradingStyle,
  years = 3
): Promise<AnalysisReportResponse> {
  if (IS_STATIC_MODE) {
    const bundle = await fetchStaticStockBundle(ticker);
    const base = bundle.a;
    const styledScore = base.style_scores?.[style] ?? base.overall_score;
    return {
      ...base,
      timeframe,
      style,
      overall_score: styledScore,
    };
  }

  const params = new URLSearchParams({ timeframe, style, years: String(years) });
  const res = await fetch(
    `${API_BASE}/api/stocks/${encodeURIComponent(ticker)}/analyze?${params.toString()}`
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "차트 분석 계산에 실패했습니다.");
  }
  return res.json();
}

export async function fetchStockBacktest(
  ticker: string,
  timeframe: Timeframe,
  style: TradingStyle,
  years = 3
): Promise<BacktestReportResponse> {
  if (IS_STATIC_MODE) {
    const bundle = await fetchStaticStockBundle(ticker);
    const baseline = await fetchStaticJson<{
      buckets: BacktestBucketStats[];
      universe_count: number;
      updated_at?: string | null;
    }>("/data/market_baseline.json").catch(() => ({
      buckets: [],
      universe_count: 0,
      updated_at: null,
    }));
    const bt = bundle.b;
    const styledScore =
      bundle.a.style_scores?.[style] ?? bt.current_score;
    return {
      ...bt,
      ticker: bt.ticker || bundle.a.stock.code,
      name: bt.name || bundle.a.stock.name,
      timeframe,
      style,
      current_score: styledScore,
      market_baseline_buckets:
        bt.market_baseline_buckets?.length > 0
          ? bt.market_baseline_buckets
          : baseline.buckets,
      market_baseline_universe_size:
        bt.market_baseline_universe_size || baseline.universe_count,
      market_baseline_updated_at:
        bt.market_baseline_updated_at || baseline.updated_at,
    };
  }

  const params = new URLSearchParams({ timeframe, style, years: String(years) });
  const res = await fetch(
    `${API_BASE}/api/stocks/${encodeURIComponent(ticker)}/backtest?${params.toString()}`
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "백테스트 검증 계산에 실패했습니다.");
  }
  return res.json();
}

export async function fetchStockFundamentals(
  ticker: string
): Promise<FundamentalsResponse> {
  if (IS_STATIC_MODE) {
    const bundle = await fetchStaticStockBundle(ticker);
    if (bundle.f) return bundle.f;
    return {
      stock: bundle.a.stock,
      has_financials: false,
      company_summary: [],
      shareholders: [],
      ownership_summary: null,
      beginner_health_score: 50,
      beginner_health_label: "요약 미제공",
      beginner_verdict:
        `${bundle.a.stock.name}의 상세 기업·재무 데이터는 순차적으로 수집·업데이트 중입니다. 상단 차트·50종 기법·백테스트 통계는 정상 제공됩니다.`,
      beginner_tips: [],
      annual_periods: [],
      annual_rows: [],
      quarter_periods: [],
      quarter_rows: [],
      peers: [],
      cached: true,
    };
  }

  const res = await fetch(
    `${API_BASE}/api/stocks/${encodeURIComponent(ticker)}/fundamentals`
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "기업·재무 정보를 불러오지 못했습니다.");
  }
  return res.json();
}

export async function runCustomAnalysis(
  ticker: string,
  timeframe: Timeframe,
  techniqueIds: string[],
  years = 3
): Promise<CustomAnalyzeResponse> {
  if (IS_STATIC_MODE) {
    const bundle = await fetchStaticStockBundle(ticker);
    const selected = bundle.a.techniques.filter((t) =>
      techniqueIds.includes(t.id)
    );
    const active = selected.filter(
      (t) => t.status !== "na" && t.score !== null
    );
    const customScore =
      active.length > 0
        ? Math.round(
            (active.reduce((s, t) => s + (t.score ?? 50), 0) / active.length) *
              10
          ) / 10
        : 50;
    const summary =
      active.length === 0
        ? "선택하신 기법들이 현재 차트에서 미감지 상태라 기준 점수(50점)로 표시됩니다."
        : customScore >= 70
          ? `선택하신 ${active.length}개 활성 기법 평균 점수가 ${customScore.toFixed(1)}점으로 긍정 신호가 우세한 구간이에요.`
          : customScore >= 55
            ? `선택하신 ${active.length}개 활성 기법 평균 점수가 ${customScore.toFixed(1)}점으로 양호한 편이에요.`
            : customScore >= 42
              ? `선택하신 ${active.length}개 활성 기법 평균 점수가 ${customScore.toFixed(1)}점으로 중립 구간이에요.`
              : `선택하신 ${active.length}개 활성 기법 평균 점수가 ${customScore.toFixed(1)}점으로 주의 신호가 많은 편이에요.`;
    return {
      stock: bundle.a.stock,
      timeframe,
      selected_count: selected.length,
      active_count: active.length,
      custom_score: customScore,
      easy_summary: summary,
      selected_techniques: selected,
      score_history: bundle.b.score_history,
      custom_buckets: bundle.b.stock_buckets,
      current_bucket_insight:
        "정적 무료 호스팅 모드에서는 선택한 기법들의 현재 조합 점수 즉시 계산과 해당 종목 전체 10년 추이를 제공합니다.",
      accuracy_summary: bundle.b.accuracy_summary,
    };
  }

  const res = await fetch(
    `${API_BASE}/api/stocks/${encodeURIComponent(ticker)}/custom-analyze`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        timeframe,
        technique_ids: techniqueIds,
        years,
      }),
    }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "커스텀 조합 분석에 실패했습니다.");
  }
  return res.json();
}

export async function compareStocks(
  tickers: string[],
  timeframe: Timeframe,
  style: TradingStyle
): Promise<CompareResponse> {
  if (IS_STATIC_MODE) {
    const bundles = await Promise.all(
      tickers.slice(0, 5).map((t) => fetchStaticStockBundle(t))
    );
    const items: CompareStockItem[] = bundles.map((b) => {
      const styled = b.a.style_scores?.[style] ?? b.a.overall_score;
      const midBucket = b.b.stock_buckets.find(
        (bk) => styled >= bk.min_score && styled < bk.max_score
      );
      const cp1m = b.b.recent_checkpoints?.["1m"];
      return {
        stock: b.a.stock,
        latest_close: b.a.latest_close,
        overall_score: styled,
        style_scores: b.a.style_scores,
        regime_tag: b.a.regime_tag,
        easy_headline: b.a.easy_headline,
        score_delta_4w:
          cp1m !== null && cp1m !== undefined
            ? Math.round((styled - cp1m) * 10) / 10
            : null,
        recent_checkpoints: b.b.recent_checkpoints,
        win_rate_20: midBucket?.win_rate_20 ?? b.b.accuracy_summary?.hit_rate ?? null,
        avg_return_20: midBucket?.avg_return_20 ?? null,
        sample_count: midBucket?.sample_count ?? b.b.accuracy_summary?.total_judged ?? 0,
        categories: b.a.categories,
      };
    });
    return { timeframe, style, items };
  }

  const res = await fetch(`${API_BASE}/api/stocks/compare`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tickers, timeframe, style }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "종목 비교 데이터를 불러오지 못했습니다.");
  }
  return res.json();
}

export async function fetchTodayHighlights(): Promise<TodayHighlightsResponse> {
  if (IS_STATIC_MODE) {
    return fetchStaticJson<TodayHighlightsResponse>("/data/today_highlights.json");
  }
  const res = await fetch(`${API_BASE}/api/market/today-highlights?limit=10`);
  if (!res.ok) throw new Error("오늘의 랭킹 정보를 불러오지 못했습니다.");
  return res.json();
}

export async function fetchMarketScanStatus(): Promise<MarketScanStatusResponse> {
  if (IS_STATIC_MODE) {
    const meta = await fetchStaticJson<{
      ready?: boolean;
      universe_count: number;
      updated_at?: string | null;
      baseline_samples: number;
    }>("/data/leaderboard_meta.json");
    return {
      universe_count: meta.universe_count,
      updated_at: meta.updated_at,
      baseline_samples: meta.baseline_samples,
      ready: meta.ready ?? true,
    };
  }

  const res = await fetch(`${API_BASE}/api/market/scan-status`);
  if (!res.ok) throw new Error("시장 스캔 상태를 확인하지 못했습니다.");
  return res.json();
}

export async function triggerMarketScan(): Promise<MarketScanStatusResponse> {
  if (IS_STATIC_MODE) {
    return fetchMarketScanStatus();
  }
  const res = await fetch(`${API_BASE}/api/market/scan`, { method: "POST" });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "시장 스캔 실행에 실패했습니다.");
  }
  return res.json();
}

export async function fetchLeaderboard(
  techniqueId: string,
  limit = 100
): Promise<LeaderboardResponse> {
  if (IS_STATIC_MODE) {
    const data = await fetchStaticJson<LeaderboardResponse>(
      `/data/leaderboard/${encodeURIComponent(techniqueId)}.json`
    );
    return {
      ...data,
      entries: data.entries.slice(0, limit),
    };
  }

  const params = new URLSearchParams({
    technique_id: techniqueId,
    limit: String(limit),
  });
  const res = await fetch(
    `${API_BASE}/api/market/leaderboard?${params.toString()}`
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "기법별 순위를 불러오지 못했습니다.");
  }
  return res.json();
}

export async function fetchHighReliabilityStocks(params: {
  market?: MarketCode;
  topK?: number;
  techniqueId?: string | null;
  direction?: "bullish" | "bearish";
  limit?: number;
} = {}): Promise<HighReliabilityStocksResponse> {
  const qs = new URLSearchParams({
    market: params.market ?? "KOSPI",
    top_k: String(params.topK ?? 10),
    direction: params.direction ?? "bullish",
    limit: String(params.limit ?? 100),
  });
  if (params.techniqueId) qs.set("technique_id", params.techniqueId);
  const res = await fetch(
    `${API_BASE}/api/market/high-reliability-stocks?${qs.toString()}`
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      err.detail || "과거 일치 기업을 불러오지 못했습니다."
    );
  }
  return res.json();
}

export async function startFullMarketScan(
  market: MarketCode
): Promise<MarketScanJobStatus> {
  if (IS_STATIC_MODE) {
    return {
      market,
      status: "done",
      processed: 0,
      total: 0,
      succeeded: 0,
      elapsed_sec: 0,
      ready: true,
      universe_count: 0,
      total_listed: 0,
    };
  }
  const res = await fetch(
    `${API_BASE}/api/market/scan-market?market=${encodeURIComponent(market)}`,
    { method: "POST" }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `${market} 전종목 스캔 시작에 실패했습니다.`);
  }
  return res.json();
}

export async function fetchFullMarketScanStatus(
  market: MarketCode
): Promise<MarketScanJobStatus> {
  if (IS_STATIC_MODE) {
    return {
      market,
      status: "idle",
      processed: 0,
      total: 0,
      succeeded: 0,
      elapsed_sec: 0,
      ready: true,
      universe_count: 0,
      total_listed: 0,
    };
  }
  const res = await fetch(
    `${API_BASE}/api/market/scan-market/status?market=${encodeURIComponent(market)}`
  );
  if (!res.ok) {
    throw new Error("스캔 진행 상태를 확인하지 못했습니다.");
  }
  return res.json();
}

export async function fetchAutoBatchStatus(): Promise<AutoBatchStatus> {
  if (IS_STATIC_MODE) {
    const meta = await fetchStaticJson<{ updated_at?: string | null }>(
      "/data/meta.json"
    ).catch(() => ({ updated_at: null }));
    return {
      enabled: true,
      running: false,
      current_step: null,
      schedule_label: "평일 장 마감 후 16:20 KST 자동 배치 (GitHub Actions)",
      next_run_at: "평일 16:20 KST",
      last_batch_at: meta.updated_at || null,
      last_batch_status: "success",
      last_batch_summary: "정적 백테스팅·랭킹 데이터 자동 갱신",
      cache_ttl_minutes: 1440,
    };
  }
  const res = await fetch(`${API_BASE}/api/market/batch-status`);
  if (!res.ok) {
    throw new Error("자동 배치 상태를 불러오지 못했습니다.");
  }
  return res.json();
}

export async function fetchWellFittingStocks(params: {
  market?: MarketCode;
  techniqueId?: string | null;
  sortBy?: "hits" | "rate" | "reliability";
  signalFilter?: "all" | "bullish" | "bearish";
  excludeNa?: boolean;
  limit?: number;
} = {}): Promise<WellFittingStocksResponse> {
  if (IS_STATIC_MODE) {
    const mkt = params.market ?? "KOSPI";
    const tid = params.techniqueId || "struct_dow";
    const [catalog, raw] = await Promise.all([
      fetchStaticJson<WellFittingTechniqueOption[]>(
        `/data/well_fitting/catalog_${mkt}.json`
      ).catch(() => []),
      fetchStaticJson<WellFittingStocksResponse>(
        `/data/well_fitting/${mkt}_${encodeURIComponent(tid)}.json`
      ),
    ]);
    let entries = [...raw.entries];
    if (params.excludeNa) {
      entries = entries.filter(
        (e) => e.current_score !== null && e.current_score !== undefined
      );
    }
    if (params.signalFilter === "bullish") {
      entries = entries.filter(
        (e) => e.current_score !== null && e.current_score !== undefined && e.current_score >= 60
      );
    } else if (params.signalFilter === "bearish") {
      entries = entries.filter(
        (e) => e.current_score !== null && e.current_score !== undefined && e.current_score < 45
      );
    }
    const sortBy = params.sortBy ?? "hits";
    if (sortBy === "rate") {
      entries.sort(
        (a, b) =>
          (b.total_judged >= 5 ? 1 : 0) - (a.total_judged >= 5 ? 1 : 0) ||
          b.hit_rate - a.hit_rate ||
          b.hit_count - a.hit_count
      );
    } else if (sortBy === "reliability") {
      entries.sort(
        (a, b) =>
          b.reliability_score - a.reliability_score ||
          b.hit_count - a.hit_count
      );
    } else {
      entries.sort(
        (a, b) =>
          b.hit_count - a.hit_count ||
          b.hit_rate - a.hit_rate ||
          (b.current_score ?? 0) - (a.current_score ?? 0)
      );
    }
    const ranked = entries.slice(0, params.limit ?? 100).map((e, i) => ({
      ...e,
      rank: i + 1,
    }));
    return {
      ...raw,
      sort_by: sortBy,
      signal_filter: params.signalFilter ?? "all",
      techniques_catalog: catalog,
      entries: ranked,
    };
  }

  const qs = new URLSearchParams({
    market: params.market ?? "KOSPI",
    sort_by: params.sortBy ?? "hits",
    signal_filter: params.signalFilter ?? "all",
    exclude_na: String(params.excludeNa ?? false),
    limit: String(params.limit ?? 100),
  });
  if (params.techniqueId) qs.set("technique_id", params.techniqueId);
  const res = await fetch(
    `${API_BASE}/api/market/well-fitting-stocks?${qs.toString()}`
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      err.detail || "과거 일치 기업 순위를 불러오지 못했습니다."
    );
  }
  return res.json();
}

export async function recordVisit(
  clientId?: string
): Promise<VisitorStatsResponse> {
  const res = await fetch(`${API_BASE}/api/analytics/visit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: clientId ?? null }),
  });
  if (!res.ok) throw new Error("방문자 통계를 불러오지 못했습니다.");
  return res.json();
}

export async function fetchVisitorStats(): Promise<VisitorStatsResponse> {
  const res = await fetch(`${API_BASE}/api/analytics/visitors`);
  if (!res.ok) throw new Error("방문자 통계를 불러오지 못했습니다.");
  return res.json();
}

export async function submitContactMessage(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<ContactSubmitResponse> {
  if (IS_STATIC_MODE) {
    const web3Key = process.env.NEXT_PUBLIC_WEB3FORMS_ACCESS_KEY;
    if (web3Key) {
      const wfRes = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: web3Key,
          subject: `[실버카우랩 문의] ${payload.subject || "일반 문의"}`,
          from_name: payload.name,
          email: payload.email,
          message: `보낸이: ${payload.name} (${payload.email})\n유형: ${payload.subject}\n\n${payload.message}`,
        }),
      });
      const wfJson = (await wfRes.json().catch(() => ({}))) as {
        success?: boolean;
        message?: string;
      };
      if (wfRes.ok && wfJson.success) {
        return {
          ok: true,
          id: Date.now() % 100000,
          message: "문의가 운영팀 이메일로 정상 접수되었습니다. 확인 후 답변드리겠습니다.",
        };
      }
      throw new Error(wfJson.message || "문의 메일 전송에 실패했습니다.");
    }

    if (typeof window !== "undefined") {
      const mailtoUrl = `mailto:hwanwkd@naver.com?subject=${encodeURIComponent(
        `[실버카우랩 문의] ${payload.subject}`
      )}&body=${encodeURIComponent(
        `보낸이: ${payload.name} (${payload.email})\n\n${payload.message}`
      )}`;
      window.location.href = mailtoUrl;
    }
    return {
      ok: true,
      id: Date.now() % 100000,
      message: "메일 작성 창을 열었습니다. (직접 발송 주소: hwanwkd@naver.com)",
    };
  }

  const res = await fetch(`${API_BASE}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "문의 접수에 실패했습니다.");
  }
  return res.json();
}
