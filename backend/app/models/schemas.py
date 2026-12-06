from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel

Timeframe = Literal["D", "W", "M"]
TradingStyle = Literal["overall", "scalp", "swing", "long"]
TechniqueStatus = Literal["bullish", "neutral", "bearish", "na"]


class StockInfo(BaseModel):
    code: str
    name: str
    market: str
    close: Optional[float] = None
    change_ratio: Optional[float] = None
    marcap: Optional[float] = None


class CandleBar(BaseModel):
    time: str  # YYYY-MM-DD
    open: float
    high: float
    low: float
    close: float
    volume: float


class StockOHLCVResponse(BaseModel):
    stock: StockInfo
    timeframe: Timeframe
    count: int
    candles: List[CandleBar]
    source: str = "FinanceDataReader"
    cached: bool = False


class TechniqueResult(BaseModel):
    id: str
    name: str
    category: str
    category_key: str
    score: Optional[float] = None
    status: TechniqueStatus
    signal_label: str
    summary_easy: str
    up_condition: str
    down_condition: str
    metrics: Dict[str, Any] = {}


class CategorySummary(BaseModel):
    key: str
    name: str
    score: Optional[float] = None
    active_count: int
    total_count: int
    easy_comment: str


class WhatIfScenario(BaseModel):
    label: str
    target_price: float
    price_change_pct: float
    volume_multiplier: float
    projected_score: float
    score_delta: float
    explanation: str


class OverlayPoint(BaseModel):
    time: str
    value: float


class AnalysisReportResponse(BaseModel):
    stock: StockInfo
    timeframe: Timeframe
    style: TradingStyle
    as_of: str
    latest_close: float
    overall_score: float
    style_scores: Dict[str, float]
    style_reasons: Dict[str, str] = {}
    regime_tag: str
    easy_headline: str
    bullish_factors: List[str]
    risk_factors: List[str]
    what_if_scenarios: List[WhatIfScenario]
    categories: List[CategorySummary]
    techniques: List[TechniqueResult]
    overlays: Dict[str, List[OverlayPoint]] = {}
    key_levels: Dict[str, float] = {}


class ScoreHistoryPoint(BaseModel):
    time: str
    close: float
    overall_score: float
    scalp_score: float
    swing_score: float
    long_score: float
    next_week_return_pct: Optional[float] = None
    next_week_close: Optional[float] = None
    next_week_date: Optional[str] = None
    direction_match: Optional[str] = None  # "hit" | "miss" | "neutral" | None


class CheckpointDetail(BaseModel):
    label: str
    date: Optional[str] = None
    close: Optional[float] = None
    score: Optional[float] = None
    delta_from_prev: Optional[float] = None
    next_week_return_pct: Optional[float] = None
    next_week_close: Optional[float] = None
    next_week_date: Optional[str] = None
    direction_match: Optional[str] = None  # "hit" | "miss" | "neutral" | None
    summary_easy: str = ""
    reasons: List[str] = []


class DirectionAccuracySummary(BaseModel):
    total_judged: int
    hit_count: int
    miss_count: int
    neutral_count: int
    hit_rate: float
    bullish_total: int
    bullish_hit: int
    bullish_rate: float
    bearish_total: int
    bearish_hit: int
    bearish_rate: float
    bull_cutoff: float = 60.0
    bear_cutoff: float = 45.0
    verdict_label: str
    rule_text: str


class BacktestBucketStats(BaseModel):
    bucket_label: str
    min_score: float
    max_score: float
    sample_count: int
    win_rate_5: float
    avg_return_5: float
    win_rate_20: float
    avg_return_20: float
    win_rate_60: float
    avg_return_60: float
    avg_mdd_20: float


class TrendStats(BaseModel):
    label: str
    sample_count: int
    win_rate_20: float
    avg_return_20: float


class TechniqueAccuracyRank(BaseModel):
    rank: int
    id: str
    name: str
    category: str
    category_key: str
    total_judged: int
    hit_count: int
    miss_count: int
    neutral_count: int
    na_count: int
    hit_rate: float
    reliability_score: float
    bullish_total: int
    bullish_hit: int
    avg_bull_return: Optional[float] = None
    bearish_total: int
    bearish_hit: int
    avg_bear_return: Optional[float] = None
    current_score: Optional[float] = None
    current_status: TechniqueStatus
    current_signal_label: str


class BacktestReportResponse(BaseModel):
    ticker: str
    name: str
    timeframe: Timeframe
    style: TradingStyle
    current_score: float
    score_trend_summary: str
    recent_checkpoints: Dict[str, Optional[float]]
    checkpoint_details: List[CheckpointDetail] = []
    score_history: List[ScoreHistoryPoint]
    stock_buckets: List[BacktestBucketStats]
    stock_trend_stats: List[TrendStats]
    current_bucket_insight: str
    market_baseline_buckets: List[BacktestBucketStats]
    market_baseline_universe_size: int = 0
    market_baseline_updated_at: Optional[str] = None
    accuracy_summary: Optional[DirectionAccuracySummary] = None
    technique_rankings: List[TechniqueAccuracyRank] = []


class CustomAnalyzeRequest(BaseModel):
    timeframe: Timeframe = "D"
    technique_ids: List[str]
    years: int = 10


class CustomAnalyzeResponse(BaseModel):
    stock: StockInfo
    timeframe: Timeframe
    selected_count: int
    active_count: int
    custom_score: float
    easy_summary: str
    selected_techniques: List[TechniqueResult]
    score_history: List[ScoreHistoryPoint]
    custom_buckets: List[BacktestBucketStats]
    current_bucket_insight: str
    accuracy_summary: Optional[DirectionAccuracySummary] = None


class LeaderboardEntry(BaseModel):
    rank: int
    code: str
    name: str
    market: str
    close: float
    technique_score: float
    overall_score: float
    signal_label: str
    summary_easy: str


class LeaderboardResponse(BaseModel):
    technique_id: str
    technique_name: str
    category: str
    universe_count: int
    matched_count: int
    updated_at: Optional[str] = None
    entries: List[LeaderboardEntry]


class MarketScanStatusResponse(BaseModel):
    universe_count: int
    updated_at: Optional[str] = None
    baseline_samples: int
    ready: bool


class MarketTechniqueReliability(BaseModel):
    rank: int
    id: str
    name: str
    category: str
    total_judged: int
    hit_count: int
    miss_count: int
    hit_rate: float
    reliability_score: float
    avg_bull_return: Optional[float] = None
    avg_bear_return: Optional[float] = None


class MatchedReliableTechnique(BaseModel):
    id: str
    name: str
    rank: int
    reliability_score: float
    hit_rate: float
    stock_score: float
    signal_label: str


class HighReliabilityStockEntry(BaseModel):
    rank: int
    code: str
    name: str
    market: str
    close: float
    overall_score: float
    matched_count: int
    total_trusted: int
    avg_trusted_score: float
    matched_techniques: List[MatchedReliableTechnique]


class AutoBatchStatus(BaseModel):
    enabled: bool = True
    running: bool = False
    current_step: Optional[str] = None
    schedule_label: str
    next_run_at: str
    last_batch_at: Optional[str] = None
    last_batch_status: Optional[str] = None
    last_batch_summary: Optional[str] = None
    cache_ttl_minutes: int = 60


class HighReliabilityStocksResponse(BaseModel):
    market: str = "KOSPI"
    ready: bool = True
    updated_at: Optional[str] = None
    universe_count: int
    total_listed: int = 0
    direction: str
    top_k: int
    trusted_techniques: List[MarketTechniqueReliability]
    selected_technique_ids: List[str]
    stocks: List[HighReliabilityStockEntry]


class MarketScanJobStatus(BaseModel):
    market: str
    status: str  # "idle" | "running" | "done" | "error"
    processed: int = 0
    total: int = 0
    succeeded: int = 0
    elapsed_sec: float = 0.0
    ready: bool = False
    universe_count: int = 0
    total_listed: int = 0
    updated_at: Optional[str] = None
    error: Optional[str] = None


class WellFittingTechniqueOption(BaseModel):
    id: str
    name: str
    category: str
    rank: int
    hit_rate: float
    reliability_score: float
    max_hit_count: int = 0


class WellFittingCompanyEntry(BaseModel):
    rank: int
    code: str
    name: str
    market: str
    close: float
    overall_score: float
    hit_count: int
    total_judged: int
    miss_count: int
    hit_rate: float
    reliability_score: float
    bull_hit: int = 0
    bull_total: int = 0
    bear_hit: int = 0
    bear_total: int = 0
    current_score: Optional[float] = None
    current_signal_label: str = "미감지"


class WellFittingStocksResponse(BaseModel):
    market: str = "KOSPI"
    ready: bool = True
    has_per_stock_perf: bool = True
    updated_at: Optional[str] = None
    universe_count: int
    total_listed: int = 0
    technique_id: str
    technique_name: str
    technique_category: str
    eval_checkpoints_count: int = 15
    sort_by: str = "hits"
    signal_filter: str = "all"
    techniques_catalog: List[WellFittingTechniqueOption] = []
    entries: List[WellFittingCompanyEntry] = []


class CompareRequest(BaseModel):
    tickers: List[str]
    timeframe: Timeframe = "D"
    style: TradingStyle = "overall"


class CompareStockItem(BaseModel):
    stock: StockInfo
    latest_close: float
    overall_score: float
    style_scores: Dict[str, float]
    regime_tag: str
    easy_headline: str
    score_delta_4w: Optional[float] = None
    recent_checkpoints: Dict[str, Optional[float]]
    win_rate_20: Optional[float] = None
    avg_return_20: Optional[float] = None
    sample_count: int = 0
    categories: List[CategorySummary]


class CompareResponse(BaseModel):
    timeframe: Timeframe
    style: TradingStyle
    items: List[CompareStockItem]


class DailyVisitorCount(BaseModel):
    date: str
    visitors: int


class VisitRecordRequest(BaseModel):
    client_id: Optional[str] = None


class VisitorStatsResponse(BaseModel):
    today_visitors: int
    total_visitors: int
    today_pageviews: int
    total_pageviews: int
    recent_7_days: List[DailyVisitorCount] = []


class ContactMessageRequest(BaseModel):
    name: str
    email: str
    subject: str
    message: str


class ContactMessageResponse(BaseModel):
    ok: bool = True
    id: int
    message: str


class TodayHighlightStock(BaseModel):
    rank: int
    code: str
    name: str
    market: str
    close: float
    overall_score: float
    hit_rate: Optional[float] = None
    hit_count: Optional[int] = None
    total_judged: Optional[int] = None
    best_tech_name: Optional[str] = None
    best_tech_rate: Optional[float] = None


class TodayHighlightsResponse(BaseModel):
    updated_at: Optional[str] = None
    kospi_count: int = 0
    kosdaq_count: int = 0
    top_overall_stocks: List[TodayHighlightStock] = []
    top_hit_stocks: List[TodayHighlightStock] = []
    popular_stocks: List[StockInfo] = []


class FinancialPeriodColumn(BaseModel):
    key: str
    title: str
    is_consensus: bool = False


class FinancialRowItem(BaseModel):
    label: str
    unit: str = ""
    values: Dict[str, Optional[float]] = {}


class PeerCompanyItem(BaseModel):
    code: str
    name: str
    market: str
    close: Optional[float] = None
    change_ratio: Optional[float] = None


class ShareholderItem(BaseModel):
    name: str
    shares: Optional[int] = None
    ratio: float


class FundamentalsResponse(BaseModel):
    stock: StockInfo
    has_financials: bool = False
    market_cap_text: Optional[str] = None
    foreign_rate: Optional[str] = None
    high_52w: Optional[float] = None
    low_52w: Optional[float] = None
    current_price: Optional[float] = None
    per: Optional[float] = None
    cns_per: Optional[float] = None
    pbr: Optional[float] = None
    eps: Optional[float] = None
    bps: Optional[float] = None
    roe: Optional[float] = None
    debt_ratio: Optional[float] = None
    reserve_ratio: Optional[float] = None
    operating_margin: Optional[float] = None
    dividend_yield: Optional[float] = None
    dividend_per_share: Optional[float] = None
    company_summary: List[str] = []
    shareholders: List[ShareholderItem] = []
    ownership_summary: Optional[str] = None
    beginner_health_score: int = 50
    beginner_health_label: str = "보통 · 추가 확인"
    beginner_verdict: str = ""
    beginner_tips: List[str] = []
    annual_periods: List[FinancialPeriodColumn] = []
    annual_rows: List[FinancialRowItem] = []
    quarter_periods: List[FinancialPeriodColumn] = []
    quarter_rows: List[FinancialRowItem] = []
    peers: List[PeerCompanyItem] = []
    updated_at: Optional[str] = None
    cached: bool = False
