"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Search,
  BarChart3,
  BookOpen,
  Trophy,
  GraduationCap,
  ShieldCheck,
  Compass,
  ChevronDown,
  ChevronUp,
  LineChart,
  Target,
  History,
  Award,
  Sliders,
  HelpCircle,
  Building2,
  X,
} from "lucide-react";
import StockChart from "@/components/StockChart";
import AnalysisDashboard from "@/components/AnalysisDashboard";
import BacktestPanel from "@/components/BacktestPanel";
import CustomComboPanel from "@/components/CustomComboPanel";
import CompanyInfoPanel from "@/components/CompanyInfoPanel";
import TechniqueFitRankingPanel from "@/components/TechniqueFitRankingPanel";
import HighReliabilityStocksView from "@/components/HighReliabilityStocksView";
import LeaderboardView from "@/components/LeaderboardView";
import EncyclopediaView from "@/components/EncyclopediaView";
import GlossaryModal from "@/components/GlossaryModal";
import InfoTip from "@/components/InfoTip";
import MascotLoader from "@/components/MascotLoader";
import QuickVerdictCard from "@/components/QuickVerdictCard";
import ShareButton from "@/components/ShareButton";
import VisitorCounterBadge from "@/components/VisitorCounterBadge";
import MobileTopNav from "@/components/MobileTopNav";
import { getMascotForScore } from "@/lib/mascot";
import {
  IS_STATIC_MODE,
  fetchStockAnalysis,
  fetchStockBacktest,
  fetchStockFundamentals,
  fetchStockOHLCV,
  fetchTodayHighlights,
  searchStocks,
  type AnalysisReportResponse,
  type BacktestReportResponse,
  type FundamentalsResponse,
  type StockInfo,
  type StockOHLCVResponse,
  type TechniqueResult,
  type Timeframe,
  type TodayHighlightsResponse,
  type TradingStyle,
} from "@/lib/api";

const TIMEFRAME_LABELS: { key: Timeframe; label: string }[] = [
  { key: "D", label: "일봉" },
  { key: "W", label: "주봉" },
  { key: "M", label: "월봉" },
];

type MainTab = "analyze" | "reliable" | "leaderboard" | "encyclopedia";

interface HomeClientProps {
  initialTicker?: string;
  initialOhlcv?: StockOHLCVResponse | null;
  initialAnalysis?: AnalysisReportResponse | null;
  initialBacktest?: BacktestReportResponse | null;
  initialFundamentals?: FundamentalsResponse | null;
  initialHighlights?: TodayHighlightsResponse | null;
  educationHub?: React.ReactNode;
}

export default function HomeClient({
  initialTicker = "005930",
  initialOhlcv = null,
  initialAnalysis = null,
  initialBacktest = null,
  initialFundamentals = null,
  initialHighlights = null,
  educationHub = null,
}: HomeClientProps) {
  const [activeTab, setActiveTab] = useState<MainTab>("analyze");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [suggestions, setSuggestions] = useState<StockInfo[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedTicker, setSelectedTicker] = useState(initialTicker);
  const [selectedStockName, setSelectedStockName] = useState(
    initialOhlcv?.stock.name || initialAnalysis?.stock.name || initialTicker
  );
  const [timeframe, setTimeframe] = useState<Timeframe>("D");
  const [style, setStyle] = useState<TradingStyle>("overall");

  const [showMA, setShowMA] = useState(true);
  const [showBB, setShowBB] = useState(false);
  const [showLevels, setShowLevels] = useState(true);
  const [focusedTechId, setFocusedTechId] = useState<string | null>(null);

  const [chartData, setChartData] = useState<StockOHLCVResponse | null>(
    initialOhlcv
  );
  const [analysis, setAnalysis] = useState<AnalysisReportResponse | null>(
    initialAnalysis
  );
  const [backtest, setBacktest] = useState<BacktestReportResponse | null>(
    initialBacktest
  );
  const [fundamentals, setFundamentals] = useState<FundamentalsResponse | null>(
    initialFundamentals
  );
  const [loading, setLoading] = useState(false);
  const [btLoading, setBtLoading] = useState(false);
  const [fundLoading, setFundLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [openSections, setOpenSections] = useState<{
    chart: boolean;
    techniques: boolean;
    backtest: boolean;
    ranking: boolean;
    combo: boolean;
    company: boolean;
  }>({
    chart: false,
    techniques: false,
    backtest: false,
    ranking: false,
    combo: false,
    company: false,
  });
  const [highlights, setHighlights] = useState<TodayHighlightsResponse | null>(
    initialHighlights
  );

  const usedInitialData = useRef(
    Boolean(initialOhlcv && initialAnalysis && initialBacktest)
  );
  const loadedOhlcvKeyRef = useRef<string>(
    initialOhlcv ? `${initialOhlcv.stock.code}:${initialOhlcv.timeframe}` : ""
  );
  const loadedFundamentalsTickerRef = useRef<string>(
    initialFundamentals ? initialFundamentals.stock.code : ""
  );

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const codeParam = params.get("code");
      if (codeParam && /^\d{6}$/.test(codeParam.trim())) {
        setSelectedTicker(codeParam.trim());
      }
      const tabParam = params.get("tab");
      if (
        tabParam === "analyze" ||
        tabParam === "reliable" ||
        tabParam === "leaderboard" ||
        tabParam === "encyclopedia"
      ) {
        setActiveTab(tabParam);
      }
    }
    if (!IS_STATIC_MODE || !initialHighlights) {
      fetchTodayHighlights()
        .then((res) => setHighlights(res))
        .catch(() => {});
    }
  }, [initialHighlights]);

  useEffect(() => {
    let active = true;
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const results = await searchStocks(query, 12);
        if (active) {
          setSuggestions(results);
          setHighlightedIdx(results.length > 0 ? 0 : -1);
        }
      } catch {
        if (active) {
          setSuggestions([]);
          setHighlightedIdx(-1);
        }
      } finally {
        if (active) setSearching(false);
      }
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    // In static mode with initial SSR stock data already loaded,
    // skip the redundant mount fetch for initialTicker/D/overall.
    if (
      usedInitialData.current &&
      IS_STATIC_MODE &&
      selectedTicker === initialTicker &&
      timeframe === "D" &&
      style === "overall"
    ) {
      usedInitialData.current = false;
      return;
    }
    usedInitialData.current = false;

    let active = true;
    const ohlcvKey = `${selectedTicker}:${timeframe}`;
    const needOhlcv = loadedOhlcvKeyRef.current !== ohlcvKey;

    async function loadPrimary() {
      setLoading(true);
      setError(null);
      try {
        const [ohlcvRes, analysisRes] = await Promise.all([
          needOhlcv
            ? fetchStockOHLCV(selectedTicker, timeframe, 10)
            : Promise.resolve(null),
          fetchStockAnalysis(selectedTicker, timeframe, style, 10),
        ]);
        if (active) {
          if (ohlcvRes) {
            setChartData(ohlcvRes);
            setSelectedStockName(ohlcvRes.stock.name);
            loadedOhlcvKeyRef.current = ohlcvKey;
          }
          setAnalysis(analysisRes);
          setSelectedStockName(analysisRes.stock.name);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "오류가 발생했습니다.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    async function loadBacktest() {
      setBtLoading(true);
      try {
        const btRes = await fetchStockBacktest(selectedTicker, timeframe, style, 10);
        if (active) setBacktest(btRes);
      } catch {
        if (active) setBacktest(null);
      } finally {
        if (active) setBtLoading(false);
      }
    }

    loadPrimary();
    loadBacktest();
    return () => {
      active = false;
    };
  }, [selectedTicker, timeframe, style]);

  useEffect(() => {
    if (loadedFundamentalsTickerRef.current === selectedTicker) {
      return;
    }
    let active = true;
    setFundLoading(true);
    fetchStockFundamentals(selectedTicker)
      .then((res) => {
        if (active) {
          setFundamentals(res);
          loadedFundamentalsTickerRef.current = selectedTicker;
        }
      })
      .catch(() => {
        if (active) setFundamentals(null);
      })
      .finally(() => {
        if (active) setFundLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedTicker]);

  const handleSelectStock = (stock: StockInfo) => {
    setSelectedTicker(stock.code);
    setSelectedStockName(stock.name);
    setQuery(`${stock.name} (${stock.code})`);
    setShowSuggestions(false);
    setHighlightedIdx(-1);
    setActiveTab("analyze");
    searchInputRef.current?.blur();
  };

  const handleSearchSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const raw = query.trim();
    if (!raw) {
      setShowSuggestions(true);
      return;
    }

    // If highlighted row exists and search results are already synced, pick it
    if (
      !searching &&
      highlightedIdx >= 0 &&
      suggestions[highlightedIdx]
    ) {
      handleSelectStock(suggestions[highlightedIdx]);
      return;
    }

    // Extract 6-digit code if query is in "종목명 (005930)" format
    const parenCode = raw.match(/\((\d{6})\)$/)?.[1];
    const lookupTerm = parenCode || raw;

    setSearching(true);
    try {
      const results = await searchStocks(lookupTerm, 12);
      setSuggestions(results);
      if (results.length > 0) {
        handleSelectStock(results[0]);
      } else {
        setShowSuggestions(true);
        setHighlightedIdx(-1);
      }
    } catch {
      setShowSuggestions(true);
    } finally {
      setSearching(false);
    }
  };

  const handleJumpToStock = (
    code: string,
    focusTechId?: string,
    stockName?: string
  ) => {
    const resolvedName =
      stockName ||
      highlights?.top_overall_stocks.find((h) => h.code === code)?.name ||
      highlights?.top_hit_stocks.find((h) => h.code === code)?.name ||
      suggestions.find((s) => s.code === code)?.name ||
      (code === "005930" ? "삼성전자" : code);
    setSelectedTicker(code);
    setSelectedStockName(resolvedName);
    setFocusedTechId(focusTechId ?? null);
    setActiveTab("analyze");
    if (focusTechId) {
      setOpenSections((prev) => ({ ...prev, chart: true }));
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const latestCandle =
    chartData && chartData.candles.length > 0
      ? chartData.candles[chartData.candles.length - 1]
      : null;

  const focusedTech: TechniqueResult | null =
    focusedTechId && analysis
      ? analysis.techniques.find((t) => t.id === focusedTechId) || null
      : null;

  const handleFocusTechOnChart = (tech: TechniqueResult) => {
    setFocusedTechId((prev) => (prev === tech.id ? null : tech.id));
    setOpenSections((prev) => ({ ...prev, chart: true }));
    setTimeout(() => {
      const el = document.getElementById("main-chart-section");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const handleFocusTechIdOnChart = (techId: string) => {
    setFocusedTechId((prev) => (prev === techId ? null : techId));
    setOpenSections((prev) => ({ ...prev, chart: true }));
    setTimeout(() => {
      const el = document.getElementById("main-chart-section");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  const headerMood = analysis ? getMascotForScore(analysis.overall_score) : null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 overflow-x-clip">
      {/* Header (sticky only on desktop so mobile saves vertical space; mobile uses MobileTopNav sticky bar right below) */}
      <header className="border-b border-slate-100 md:border-slate-200 bg-white/95 backdrop-blur md:sticky md:top-0 z-30 md:shadow-2xs">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2 sm:py-3 flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 md:flex-initial">
            <div
              className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-white p-0.5 ring-2 shadow-sm overflow-hidden shrink-0 ${
                headerMood ? headerMood.ringClass : "ring-amber-300"
              }`}
            >
              <img
                src={headerMood ? headerMood.src : "/silvercow-mascot.jpg"}
                alt={headerMood ? headerMood.alt : "실버카우 마스코트"}
                className="w-full h-full object-cover object-top rounded-full"
              />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-[13px] sm:text-base lg:text-lg leading-tight tracking-tight text-slate-900">
                <span className="block sm:inline text-amber-600">50개 차트 알고리즘</span>{" "}
                <span className="block sm:inline">백테스팅 확률 판독기</span>
              </h1>
              <p className="text-[10px] sm:text-xs text-slate-500 mt-0.5 truncate">
                스코어로 보는 쉬운 차트 분석
              </p>
            </div>
          </div>

          {/* Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="relative order-3 md:order-2 w-full md:flex-1 md:max-w-md"
          >
            <div className="flex items-center bg-slate-100 border border-slate-300 rounded-xl px-3 py-1.5 sm:py-2 focus-within:border-amber-500 focus-within:bg-white transition gap-2">
              <button
                type="submit"
                aria-label="종목 검색 실행"
                className="text-slate-500 hover:text-amber-600 shrink-0 transition"
              >
                <Search className="w-4 h-4" />
              </button>
              <input
                ref={searchInputRef}
                type="text"
                inputMode="search"
                enterKeyHint="search"
                value={query}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShowSuggestions(true);
                  setHighlightedIdx(-1);
                }}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing) return;
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setShowSuggestions(true);
                    if (suggestions.length > 0) {
                      setHighlightedIdx((prev) =>
                        prev < suggestions.length - 1 ? prev + 1 : 0
                      );
                    }
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    if (suggestions.length > 0) {
                      setHighlightedIdx((prev) =>
                        prev > 0 ? prev - 1 : suggestions.length - 1
                      );
                    }
                  } else if (e.key === "Escape") {
                    setShowSuggestions(false);
                    searchInputRef.current?.blur();
                  }
                }}
                placeholder="국내 종목명 또는 코드 검색 (예: 삼성전자, 000660)"
                className="w-full bg-transparent text-xs sm:text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />
              {query.length > 0 && !searching && (
                <button
                  type="button"
                  aria-label="검색어 지우기"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setQuery("");
                    setSuggestions([]);
                    setHighlightedIdx(-1);
                    setShowSuggestions(true);
                    searchInputRef.current?.focus();
                  }}
                  className="p-0.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200 shrink-0 transition"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {searching && (
                <div className="flex items-center gap-1 shrink-0 text-[10px] font-bold text-amber-700 bg-amber-100 border border-amber-300 rounded-full px-2 py-0.5">
                  <img
                    src="/silvercow-mascot.jpg"
                    alt="검색 중"
                    className="w-4 h-4 rounded-full object-cover object-top animate-mascot-bob"
                  />
                  <span>찾는 중</span>
                </div>
              )}
            </div>

            {showSuggestions && (searching || suggestions.length > 0 || query.trim().length > 0) && (
              <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-72 overflow-y-auto z-40">
                {searching ? (
                  <div className="p-4 flex items-center justify-center">
                    <MascotLoader
                      variant="inline"
                      message="실버카우가 종목을 찾고 있어요..."
                    />
                  </div>
                ) : suggestions.length > 0 ? (
                  suggestions.map((s, idx) => (
                    <button
                      key={s.code}
                      type="button"
                      onMouseDown={() => handleSelectStock(s)}
                      onClick={() => handleSelectStock(s)}
                      onMouseEnter={() => setHighlightedIdx(idx)}
                      className={`w-full px-4 py-2.5 text-left flex items-center justify-between border-b border-slate-100 last:border-none transition ${
                        idx === highlightedIdx
                          ? "bg-amber-50/90"
                          : "hover:bg-amber-50/70"
                      }`}
                    >
                      <div>
                        <span className="font-medium text-sm text-slate-900">{s.name}</span>
                        <span className="ml-2 text-xs text-slate-500">{s.code}</span>
                      </div>
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-600 font-medium">
                        {s.market}
                      </span>
                    </button>
                  ))
                ) : (
                  <div className="p-4 text-center text-xs text-slate-500">
                    일치하는 종목이 없습니다. 종목명이나 6자리 코드를 확인해 주세요.
                  </div>
                )}
              </div>
            )}
          </form>

          {/* Help Glossary + Share */}
          <div className="flex items-center gap-1.5 sm:gap-2 order-2 md:order-3 shrink-0">
            <ShareButton
              compact
              stockName={chartData?.stock.name || analysis?.stock.name}
              stockCode={selectedTicker}
              score={analysis?.overall_score}
              hitRate={
                backtest?.accuracy_summary?.total_judged
                  ? backtest.accuracy_summary.hit_rate
                  : null
              }
            />
            <button
              type="button"
              onClick={() => setGlossaryOpen(true)}
              className="text-[11px] sm:text-xs px-2.5 sm:px-3 py-1.5 rounded-full bg-amber-50 border border-amber-300 text-amber-800 hover:bg-amber-100 transition flex items-center gap-1 font-semibold whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-600 shrink-0" />
              <span className="sm:hidden">용어</span>
              <span className="hidden sm:inline">초보자 용어사전</span>
            </button>
          </div>
        </div>

        {/* Desktop Navigation Tabs (hidden on mobile; mobile uses fixed 5-slot bottom nav) */}
        <div className="hidden md:flex max-w-7xl mx-auto px-4 gap-2 border-t border-slate-100 pt-1.5">
          <button
            type="button"
            onClick={() => setActiveTab("analyze")}
            className={`px-4 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === "analyze"
                ? "border-amber-500 text-amber-700 bg-amber-50/70"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 shrink-0" />
            종목 심층 분석
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("reliable")}
            className={`px-4 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === "reliable"
                ? "border-amber-500 text-amber-700 bg-amber-50/70"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            과거 일치율 모음
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("leaderboard")}
            className={`px-4 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === "leaderboard"
                ? "border-amber-500 text-amber-700 bg-amber-50/70"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" />
            기법별 Top 100
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("encyclopedia")}
            className={`px-4 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeTab === "encyclopedia"
                ? "border-amber-500 text-amber-700 bg-amber-50/70"
                : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5 shrink-0" />
            50종 백과사전
          </button>
          <Link
            href="/guides"
            className="px-4 py-2 text-xs font-semibold rounded-t-lg border-b-2 border-transparent text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50/60 transition flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Compass className="w-3.5 h-3.5 shrink-0" />
            차트 학습 가이드
          </Link>
        </div>
      </header>

      {/* Mobile Sticky 5-Slot Top Navigation (zero overlap with Samsung Scroll-to-Top or AdSense bottom anchor) */}
      <MobileTopNav activeKey={activeTab} onSelectTab={setActiveTab} />

      {/* Main Workspace */}
      <main className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-4 sm:space-y-6">
        {activeTab === "encyclopedia" && <EncyclopediaView />}

        {activeTab === "reliable" && (
          <HighReliabilityStocksView onSelectStock={handleJumpToStock} />
        )}

        {activeTab === "leaderboard" && (
          <LeaderboardView
            techniquesCatalog={analysis?.techniques || []}
            highlights={highlights}
            onSelectStock={handleJumpToStock}
          />
        )}

        {activeTab === "analyze" && (
          <>
            {/* 3-Second Instant Backtesting Verdict Card */}
            <QuickVerdictCard
              stock={
                chartData?.stock.code === selectedTicker
                  ? chartData.stock
                  : analysis?.stock.code === selectedTicker
                    ? analysis.stock
                    : {
                        code: selectedTicker,
                        name: selectedStockName || selectedTicker,
                        market: "KRX",
                      }
              }
              latestClose={
                chartData?.stock.code === selectedTicker
                  ? latestCandle?.close ?? analysis?.latest_close
                  : analysis?.stock.code === selectedTicker
                    ? analysis.latest_close
                    : null
              }
              analysis={analysis?.stock.code === selectedTicker ? analysis : null}
              backtest={backtest?.ticker === selectedTicker ? backtest : null}
              highlights={highlights}
              loading={loading}
              backtestLoading={btLoading}
              timeframe={timeframe}
              onTimeframeChange={setTimeframe}
              style={style}
              onStyleChange={setStyle}
              onFocusTechAndOpenDetails={(tid) => {
                setFocusedTechId(tid);
                setOpenSections((prev) => ({ ...prev, chart: true }));
                setTimeout(() => {
                  const el = document.getElementById("main-chart-section");
                  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                }, 80);
              }}
            />

            {error && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
                {error}
              </div>
            )}

            {/* Collapsible Curiosity Accordions */}
            <div className="space-y-3">
              {/* Accordion 1: Candle Chart & Key Price Levels */}
              <section
                id="main-chart-section"
                className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden transition"
              >
                <button
                  type="button"
                  onClick={() => toggleSection("chart")}
                  className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-amber-50/40 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
                      <LineChart className="w-4 h-4 text-rose-500" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] sm:text-sm font-bold text-slate-900 leading-snug">
                        1. 주가 차트 &amp; 지지·저항선
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {latestCandle
                          ? `최근 종가 ${latestCandle.close.toLocaleString("ko-KR")}원 · 20/60일 평균선·매물대`
                          : "주봉·월봉·일봉 흐름과 50종 기준선을 차트에서 확인"}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 sm:px-3 py-1 rounded-full shrink-0">
                    <span className="sm:hidden">{openSections.chart ? "접기" : "보기"}</span>
                    <span className="hidden sm:inline">{openSections.chart ? "접기" : "펼쳐보기"}</span>
                    {openSections.chart ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </span>
                </button>

                {openSections.chart && (
                  <div className="px-4 sm:px-5 pb-4 pt-2 border-t border-slate-100 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs">
                      {analysis && analysis.techniques.length > 0 && (
                        <select
                          aria-label="차트에 기법 겹쳐보기"
                          value={focusedTechId || ""}
                          onChange={(e) => setFocusedTechId(e.target.value || null)}
                          className="w-full sm:w-auto bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-medium outline-none focus:border-amber-500 sm:max-w-[240px]"
                        >
                          <option value="">기본 차트 (이평선·지지저항)</option>
                          {analysis.techniques.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name} ({t.score !== null ? `${t.score.toFixed(0)}점` : "미감지"})
                            </option>
                          ))}
                        </select>
                      )}
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="inline-flex items-center gap-1">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 font-medium">
                            <input
                              type="checkbox"
                              checked={showMA}
                              onChange={(e) => setShowMA(e.target.checked)}
                              className="accent-amber-500"
                            />
                            <span className="text-amber-600 font-semibold">20</span>/
                            <span className="text-purple-600 font-semibold">60</span> 이평선
                          </label>
                          <InfoTip
                            title="20/60 이평선(평균 가격선)이란?"
                            content="노란선(20봉선)은 최근 약 한 달 평균 가격, 보라선(60봉선)은 약 석 달 평균 가격이에요. 예: 현재가 60,000원이 노란선(57,000원) 위에 있으면 '최근 한 달 평균보다 높은 가격'이라는 뜻이에요."
                          />
                        </div>
                        <div className="inline-flex items-center gap-1">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 font-medium">
                            <input
                              type="checkbox"
                              checked={showBB}
                              onChange={(e) => setShowBB(e.target.checked)}
                              className="accent-sky-500"
                            />
                            <span className="text-sky-600 font-semibold">볼린저 밴드</span>
                          </label>
                          <InfoTip
                            title="볼린저 밴드(평소 주가 범위)란?"
                            content="주가가 평소 움직이는 범위를 위아래 점선으로 그린 길이에요. 예: 주가가 위쪽 선 근처면 단기적으로 많이 오른 편, 아래쪽 선 근처면 많이 내린 편으로 읽을 수 있어요."
                          />
                        </div>
                        <div className="inline-flex items-center gap-1">
                          <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 font-medium">
                            <input
                              type="checkbox"
                              checked={showLevels}
                              onChange={(e) => setShowLevels(e.target.checked)}
                              className="accent-emerald-500"
                            />
                            <span className="text-emerald-700 font-semibold">바닥(지지)</span>/
                            <span className="text-rose-600 font-semibold">천장(저항)</span>/
                            <span className="text-amber-600 font-semibold">매물대</span>
                          </label>
                          <InfoTip
                            title="지지선 · 저항선 · 최대매물대(POC)"
                            content="초록 점선(지지선)은 과거에 잘 버티던 바닥선, 분홍 점선(저항선)은 자주 막히던 천장선, 노랑 점선(매물대)은 거래가 가장 많이 몰린 가격대예요."
                          />
                        </div>
                      </div>
                    </div>

                    {loading && !chartData ? (
                      <MascotLoader
                        className="h-[290px] sm:h-[410px]"
                        message="실버카우가 차트와 50종 알고리즘을 불러오는 중이에요!"
                        subMessage="캔들, 이동평균선, 지지·저항선을 준비하고 있습니다."
                      />
                    ) : chartData && chartData.candles.length > 0 ? (
                      <div className="relative">
                        {loading && (
                          <MascotLoader
                            variant="overlay"
                            message="실버카우가 선택한 조건으로 차트를 다시 분석 중이에요!"
                            subMessage="잠시만 기다려 주세요!"
                          />
                        )}
                        <StockChart
                          candles={chartData.candles}
                          overlays={analysis?.overlays}
                          keyLevels={analysis?.key_levels}
                          showMA={showMA}
                          showBB={showBB}
                          showLevels={showLevels}
                          focusedTech={focusedTech}
                          onClearFocus={() => setFocusedTechId(null)}
                        />
                      </div>
                    ) : (
                      <div className="p-5 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                        신규 상장 등으로 거래일 데이터가 부족(40거래일 미만)하거나 배치 집계 대기 중인 종목입니다. 데이터가 쌓이면 일일 장 마감 배치 후 상세 캔들 차트와 50종 분석이 자동으로 표시됩니다.
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* Accordion 2: 50-Technique Breakdown & What-If */}
              {analysis && analysis.techniques.length > 0 && (
                <section
                  id="score-dashboard"
                  className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden transition"
                >
                  <button
                    type="button"
                    onClick={() => toggleSection("techniques")}
                    className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-amber-50/40 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                        <Target className="w-4 h-4 text-amber-600" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13px] sm:text-sm font-bold text-slate-900 leading-snug">
                          2. 50개 기법 분석 &amp; 가격 테스트
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          긍정 {analysis.techniques.filter((t) => t.status === "bullish").length}개 · 주의{" "}
                          {analysis.techniques.filter((t) => t.status === "bearish").length}개 · 점수 변화 조건 보기
                        </div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 sm:px-3 py-1 rounded-full shrink-0">
                      <span className="sm:hidden">{openSections.techniques ? "접기" : "보기"}</span>
                      <span className="hidden sm:inline">{openSections.techniques ? "접기" : "펼쳐보기"}</span>
                      {openSections.techniques ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </span>
                  </button>

                  {openSections.techniques && (
                    <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-slate-100">
                      <AnalysisDashboard
                        report={analysis}
                        activeStyle={style}
                        onStyleChange={setStyle}
                        loading={loading}
                        focusedTechId={focusedTechId}
                        onFocusTechOnChart={handleFocusTechOnChart}
                      />
                    </div>
                  )}
                </section>
              )}

              {/* Accordion 3: Historical Score & Next-Week Stats */}
              <section className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden transition">
                <button
                  type="button"
                  onClick={() => toggleSection("backtest")}
                  className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-amber-50/40 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                      <History className="w-4 h-4 text-emerald-600" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] sm:text-sm font-bold text-slate-900 leading-snug">
                        3. 10년 과거 성적 &amp; 점수 그래프
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {backtest?.accuracy_summary?.total_judged
                          ? `총 ${backtest.accuracy_summary.total_judged}회 중 ${backtest.accuracy_summary.hit_count}회 일치 (${backtest.accuracy_summary.hit_rate.toFixed(1)}%)`
                          : "점수대별 실제 주가 등락 기록 확인"}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 sm:px-3 py-1 rounded-full shrink-0">
                    <span className="sm:hidden">{openSections.backtest ? "접기" : "보기"}</span>
                    <span className="hidden sm:inline">{openSections.backtest ? "접기" : "펼쳐보기"}</span>
                    {openSections.backtest ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </span>
                </button>

                {openSections.backtest && (
                  <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-slate-100">
                    <BacktestPanel backtest={backtest} loading={btLoading} />
                  </div>
                )}
              </section>

              {/* Accordion 4: 1~50 Technique Fit Ranking */}
              {backtest?.technique_rankings && backtest.technique_rankings.length > 0 && (
                <section className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden transition">
                  <button
                    type="button"
                    onClick={() => toggleSection("ranking")}
                    className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-amber-50/40 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                        <Award className="w-4 h-4 text-amber-600" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13px] sm:text-sm font-bold text-slate-900 leading-snug">
                          4. 이 종목 맞춤 기법 Top 50
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          1위 {backtest.technique_rankings[0]?.name} (
                          {backtest.technique_rankings[0]?.hit_rate.toFixed(0)}%) · 궁합 순위 보기
                        </div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 sm:px-3 py-1 rounded-full shrink-0">
                      <span className="sm:hidden">{openSections.ranking ? "접기" : "보기"}</span>
                      <span className="hidden sm:inline">{openSections.ranking ? "접기" : "펼쳐보기"}</span>
                      {openSections.ranking ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </span>
                  </button>

                  {openSections.ranking && (
                    <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-slate-100">
                      <TechniqueFitRankingPanel
                        stockName={backtest?.name || chartData?.stock.name || selectedTicker}
                        timeframe={timeframe}
                        rankings={backtest?.technique_rankings}
                        loading={btLoading}
                        focusedTechId={focusedTechId}
                        onFocusTechIdOnChart={handleFocusTechIdOnChart}
                      />
                    </div>
                  )}
                </section>
              )}

              {/* Accordion 5: Custom Technique Combo */}
              {analysis && analysis.techniques.length > 0 && (
                <section className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden transition">
                  <button
                    type="button"
                    onClick={() => toggleSection("combo")}
                    className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-amber-50/40 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                        <Sliders className="w-4 h-4 text-slate-700" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13px] sm:text-sm font-bold text-slate-900 leading-snug">
                          5. 나만의 기법 조합 만들기
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          이동평균선 + RSI + 거래량 등 직접 점수 계산
                        </div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 sm:px-3 py-1 rounded-full shrink-0">
                      <span className="sm:hidden">{openSections.combo ? "접기" : "보기"}</span>
                      <span className="hidden sm:inline">{openSections.combo ? "접기" : "펼쳐보기"}</span>
                      {openSections.combo ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </span>
                  </button>

                  {openSections.combo && (
                    <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-slate-100">
                      <CustomComboPanel
                        ticker={selectedTicker}
                        timeframe={timeframe}
                        allTechniques={analysis.techniques}
                        defaultOpen={true}
                      />
                    </div>
                  )}
                </section>
              )}

              {/* Accordion 6: Company Overview & Financial Statements */}
              <section className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden transition">
                <button
                  type="button"
                  onClick={() => toggleSection("company")}
                  className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-amber-50/40 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                      <Building2 className="w-4 h-4 text-amber-600" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-[13px] sm:text-sm font-bold text-slate-900 leading-snug">
                        6. 기업 정보 &amp; 재무제표 쉽게 보기
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {fundamentals && fundamentals.has_financials
                          ? `재무 체력 ${fundamentals.beginner_health_score}점 · PER ${
                              fundamentals.per !== null && fundamentals.per !== undefined
                                ? `${fundamentals.per.toFixed(1)}배`
                                : "-"
                            } · 부채비율 ${
                              fundamentals.debt_ratio !== null && fundamentals.debt_ratio !== undefined
                                ? `${fundamentals.debt_ratio.toFixed(0)}%`
                                : "-"
                            }`
                          : "돈을 잘 버는지·빚은 적은지 초보자 눈높이로 정리"}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 sm:px-3 py-1 rounded-full shrink-0">
                    <span className="sm:hidden">{openSections.company ? "접기" : "보기"}</span>
                    <span className="hidden sm:inline">{openSections.company ? "접기" : "펼쳐보기"}</span>
                    {openSections.company ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </span>
                </button>

                {openSections.company && (
                  <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-slate-100">
                    <CompanyInfoPanel
                      data={fundamentals}
                      loading={fundLoading}
                    />
                  </div>
                )}
              </section>
            </div>

            {/* Static Crawler-Rich Educational Overview & Beginner FAQ */}
            <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5 mt-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-amber-50 p-0.5 ring-2 ring-amber-200 overflow-hidden shrink-0">
                    <img
                      src="/silvercow-study.jpg"
                      alt="차트 공부를 도와주는 실버카우"
                      className="w-full h-full object-cover object-top rounded-full"
                    />
                  </div>
                  <div>
                    <h2 className="text-[15px] sm:text-lg font-extrabold text-slate-900 flex items-center gap-1.5 leading-snug">
                      <HelpCircle className="hidden sm:inline w-4 h-4 text-amber-600 shrink-0" />
                      주린이를 위한 판독기 이용 가이드
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                      50개 차트 알고리즘 점수와 과거 10년 통계를 숫자로 쉽게 읽는 방법입니다.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0 text-xs">
                  <Link
                    href="/guides"
                    className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-semibold hover:bg-amber-100 transition"
                  >
                    입문·심화 20강 가이드 →
                  </Link>
                  <Link
                    href="/encyclopedia"
                    className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 font-semibold hover:bg-slate-200 transition"
                  >
                    50종 기법 백과사전 →
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600 leading-relaxed">
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 space-y-1.5">
                  <h3 className="text-sm font-bold text-slate-900">
                    1. 0~100점 차트 점수의 뜻
                  </h3>
                  <p>
                    다우 이론, 이동평균선(20일·60일·120일), 지지·저항선, 볼린저 밴드, RSI, MACD, 거래량 프로파일 등 7대 분야 50가지 차트 공식을 계산해 0~100점으로 요약합니다. <strong>70점 이상</strong>은 다수 지표가 평균 가격 위에서 탄탄하다는 뜻이고, <strong>45점 미만</strong>은 평균선 아래 주의 구간을 뜻합니다.
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 space-y-1.5">
                  <h3 className="text-sm font-bold text-slate-900">
                    2. 10년 과거 방향 일치 확률 성적표
                  </h3>
                  <p>
                    미래 주가 정보를 절대 미리 보지 않고 과거 각 날짜의 차트 점수만 계산한 뒤, <strong>점수가 높으면(60점↑) 실제 주가가 올라가고 낮으면(45점↓) 실제 주가가 내려갔는지</strong> 셉니다. 예컨대 <strong>20번 중 14번 같았다면 과거 방향 일치 확률 70%</strong>로 기록됩니다. (추천·리딩 아님)
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 space-y-1.5">
                  <h3 className="text-sm font-bold text-slate-900">
                    3. 교육·통계 참고용 원칙
                  </h3>
                  <p>
                    모든 점수와 과거 방향 일치율은 이미 지나간 공개 주가 데이터로 만든 학습·참고 자료입니다. 주가가 옆으로 흔들리는 횡보장에서는 속임수 신호가 잦고 실적·금리·뉴스에 따라 지표와 반대로 갈 수 있으므로, 특정 종목 매수·매도 추천이나 수익 보장이 아님을 꼭 기억하세요.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700 leading-relaxed">
                <div className="border border-slate-200 rounded-xl p-3.5 space-y-1">
                  <div className="font-bold text-slate-900">
                    Q. 점수가 80점 이상이면 무조건 주가가 오르나요?
                  </div>
                  <p>
                    아닙니다. 80점은 현재 차트 모양이 긍정 기준에 가깝게 정렬되었다는 뜻이지 내일 상승을 보장하지 않습니다. 특히 RSI 75점 이상 과열 구간이나 위쪽 천장선(저항선) 근처에서는 숨 고르기가 자주 나타납니다.
                  </p>
                </div>
                <div className="border border-slate-200 rounded-xl p-3.5 space-y-1">
                  <div className="font-bold text-slate-900">
                    Q. 차트를 처음 공부할 때는 무엇부터 누르면 좋을까요?
                  </div>
                  <p>
                    상단 검색창에 관심 종목을 입력한 뒤, 위 3초 성적표에서 종합 점수와 과거 방향 일치율을 확인하고 <strong>1. 주가 캔들 차트</strong>와{" "}
                    <Link href="/guides/what-is-technical-strength-index" className="text-amber-700 font-semibold underline">
                      입문 1강 가이드
                    </Link>
                    를 함께 읽어보시면 빠르게 감을 잡을 수 있습니다.
                  </p>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <GlossaryModal
        open={glossaryOpen}
        onClose={() => setGlossaryOpen(false)}
      />

      {activeTab === "analyze" && (loading || btLoading) && (
        <MascotLoader
          variant="fullscreen"
          message={`실버카우가 ${
            chartData?.stock.code === selectedTicker
              ? chartData.stock.name
              : analysis?.stock.code === selectedTicker
                ? analysis.stock.name
                : selectedStockName || selectedTicker
          } 차트를 분석 중이에요!`}
          subMessage={`${
            TIMEFRAME_LABELS.find((t) => t.key === timeframe)?.label || "일봉"
          } · ${
            style === "overall"
              ? "종합"
              : style === "scalp"
                ? "단기"
                : style === "swing"
                  ? "중기"
                  : "장기"
          } 기준 50종 점수 & 과거 방향 일치율 계산 중`}
        />
      )}

      {educationHub}

      <footer className="max-w-7xl mx-auto px-3 sm:px-4 py-6 sm:py-8 border-t border-slate-200 text-xs text-slate-500 space-y-3 bg-white/60">
        {highlights?.popular_stocks && highlights.popular_stocks.length > 0 && (
          <nav
            aria-label="주요 종목 차트 분석 바로가기"
            className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pb-2 border-b border-slate-100 text-[11px] text-slate-500"
          >
            <span className="font-semibold text-slate-600">주요 종목 분석:</span>
            {highlights.popular_stocks.slice(0, 8).map((item) => (
              <Link
                key={item.code}
                href={`/?code=${item.code}`}
                rel="nofollow"
                onClick={() => handleJumpToStock(item.code, undefined, item.name)}
                className="hover:text-amber-700 underline decoration-slate-300 underline-offset-2"
              >
                {item.name}({item.code})
              </Link>
            ))}
          </nav>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-medium text-slate-600">
              50개 차트 알고리즘 백테스팅 확률 판독기 — 교육·통계 참고용 웹앱
            </span>
            <VisitorCounterBadge />
          </div>
          <div className="flex flex-wrap items-center gap-4 text-slate-600">
            <Link href="/guides" className="hover:text-amber-700 underline">
              학습 가이드
            </Link>
            <Link href="/encyclopedia" className="hover:text-amber-700 underline">
              50종 기법 백과
            </Link>
            <Link href="/about" className="hover:text-amber-700 underline">
              서비스 소개
            </Link>
            <Link href="/contact" className="hover:text-amber-700 underline">
              문의하기
            </Link>
            <Link href="/privacy" className="hover:text-amber-700 underline">
              개인정보처리방침
            </Link>
            <Link href="/terms" className="hover:text-amber-700 underline">
              이용약관·면책고지
            </Link>
            <span className="text-slate-400">
              Chart by{" "}
              <a
                href="https://www.tradingview.com/"
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-slate-700"
              >
                TradingView Lightweight Charts
              </a>
            </span>
          </div>
        </div>
        <p className="text-[11px] text-emerald-700 font-medium">
          🕒 데이터 갱신 안내: 평일 장 마감 후 매일 오후 4시 20분(KST) 자동 배치가 실행되어 코스피·코스닥 전종목 시세·50종 지표 분석 캐시가 순차적으로 업데이트됩니다.
        </p>
        <p className="text-[11px] text-slate-500 leading-relaxed">
          ⚖️ 법적 면책 고지: 본 서비스에 표시되는 모든 차트 점수(0~100점), 패턴 설명, 과거 일치 빈도 및 가격 가정 테스트는 공개된 가격·거래량 데이터를 바탕으로 만든 <strong>교육·학습·통계 참고 자료</strong>입니다. 특정 종목의 매수·매도 추천(리딩), 목표가 제시, 투자 자문 또는 유사투자자문 행위를 제공하지 않으며, 과거 통계는 미래 수익을 보장하지 않습니다. 모든 투자 판단과 책임은 이용자 본인에게 있습니다.
        </p>
      </footer>
    </div>
  );
}
