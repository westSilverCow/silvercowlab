from contextlib import asynccontextmanager
import hashlib

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware

from app.analysis.backtest import compute_score_history_and_backtest
from app.analysis.engine import _evaluate_all_techniques, analyze_stock
from app.analysis.indicators import clamp_score
from app.analysis.scheduler import (
    get_daily_batch_status,
    start_daily_batch_scheduler,
    stop_daily_batch_scheduler,
)
from app.analysis.screener import (
    get_high_reliability_stocks,
    get_leaderboard,
    get_market_baseline_summary,
    get_market_scan_job_status,
    get_today_highlights,
    get_well_fitting_stocks,
    run_market_scan,
    start_market_scan_job,
)
from app.config import OHLCV_CACHE_TTL_SEC
from app.data.cache import (
    get_cached_analysis_result,
    get_market_scan_cache,
    get_visitor_stats,
    init_db,
    record_visit_and_get_stats,
    save_contact_message,
    set_cached_analysis_result,
)
from app.data.fetcher import (
    fetch_daily_ohlcv,
    fetch_market_index,
    get_stock_info,
    resample_ohlcv,
    search_stocks,
)
from app.data.fundamentals import fetch_company_fundamentals
from app.models.schemas import (
    AnalysisReportResponse,
    AutoBatchStatus,
    BacktestReportResponse,
    CandleBar,
    CompareRequest,
    CompareResponse,
    CompareStockItem,
    ContactMessageRequest,
    ContactMessageResponse,
    CustomAnalyzeRequest,
    CustomAnalyzeResponse,
    FundamentalsResponse,
    HighReliabilityStocksResponse,
    LeaderboardResponse,
    MarketScanJobStatus,
    MarketScanStatusResponse,
    StockInfo,
    StockOHLCVResponse,
    Timeframe,
    TodayHighlightsResponse,
    TradingStyle,
    VisitorStatsResponse,
    VisitRecordRequest,
    WellFittingStocksResponse,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    start_daily_batch_scheduler()
    try:
        yield
    finally:
        stop_daily_batch_scheduler()


app = FastAPI(
    title="SilverCow ChartScore Analyzer API",
    description="실버카우 차트스코어 분석기 — 50종 차트 기법 점수화 및 백테스트 검증 API",
    version="0.5.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _load_stock_and_market(
    ticker: str, timeframe: Timeframe, years: int
):
    code = ticker.strip().zfill(6)
    info = get_stock_info(code)
    if info is None:
        raise HTTPException(status_code=404, detail=f"종목 코드 '{code}'를 찾을 수 없습니다.")
    df_daily, cached = fetch_daily_ohlcv(code, years=years)
    df_tf = resample_ohlcv(df_daily, timeframe)
    try:
        mkt_daily = fetch_market_index(info.market, years=years)
        mkt_tf = resample_ohlcv(mkt_daily, timeframe)
    except Exception:
        mkt_tf = None
    return info, df_tf, mkt_tf, cached


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "stockchart-analyzer"}


@app.get("/api/stocks/search", response_model=list[StockInfo])
def api_search_stocks(
    q: str = Query("", description="종목명 또는 종목코드 검색어"),
    limit: int = Query(20, ge=1, le=50),
):
    try:
        return search_stocks(q, limit=limit)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.get("/api/stocks/{ticker}/ohlcv", response_model=StockOHLCVResponse)
def api_stock_ohlcv(
    ticker: str,
    timeframe: Timeframe = Query("D", description="D(일봉), W(주봉), M(월봉)"),
    years: int = Query(10, ge=1, le=15),
):
    try:
        info, df_tf, _, cached = _load_stock_and_market(ticker, timeframe, years)
    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    candles = [
        CandleBar(
            time=idx.strftime("%Y-%m-%d"),
            open=float(row["Open"]),
            high=float(row["High"]),
            low=float(row["Low"]),
            close=float(row["Close"]),
            volume=float(row["Volume"]),
        )
        for idx, row in df_tf.iterrows()
    ]

    return StockOHLCVResponse(
        stock=info,
        timeframe=timeframe,
        count=len(candles),
        candles=candles,
        cached=cached,
    )


@app.get("/api/stocks/{ticker}/fundamentals", response_model=FundamentalsResponse)
def api_stock_fundamentals(ticker: str):
    code = ticker.strip().zfill(6)
    info = get_stock_info(code)
    if info is None:
        raise HTTPException(status_code=404, detail=f"종목 코드 '{code}'를 찾을 수 없습니다.")
    try:
        return fetch_company_fundamentals(info)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.get("/api/stocks/{ticker}/analyze", response_model=AnalysisReportResponse)
def api_analyze_stock(
    ticker: str,
    timeframe: Timeframe = Query("D", description="D(일봉), W(주봉), M(월봉)"),
    style: TradingStyle = Query("overall", description="overall, scalp, swing, long"),
    years: int = Query(10, ge=1, le=15),
):
    try:
        info, df_tf, mkt_tf, _ = _load_stock_and_market(ticker, timeframe, years)
        latest_bar = df_tf.index[-1].strftime("%Y-%m-%d")
        cache_key = f"analyze:{info.code}:{timeframe}:{style}:{years}"
        cached_payload = get_cached_analysis_result(
            cache_key, latest_bar, OHLCV_CACHE_TTL_SEC
        )
        if cached_payload is not None:
            return AnalysisReportResponse(**cached_payload)

        res = analyze_stock(
            stock=info,
            df=df_tf,
            timeframe=timeframe,
            style=style,
            market_df=mkt_tf,
        )
        set_cached_analysis_result(cache_key, latest_bar, res.model_dump())
        return res
    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.get("/api/stocks/{ticker}/backtest", response_model=BacktestReportResponse)
def api_stock_backtest(
    ticker: str,
    timeframe: Timeframe = Query("D"),
    style: TradingStyle = Query("overall"),
    years: int = Query(10, ge=1, le=15),
):
    try:
        info, df_tf, mkt_tf, _ = _load_stock_and_market(ticker, timeframe, years)
        latest_bar = df_tf.index[-1].strftime("%Y-%m-%d")
        cache_key = f"backtest:{info.code}:{timeframe}:{style}:{years}"
        mkt_buckets, universe_size, updated_at = get_market_baseline_summary()

        cached_payload = get_cached_analysis_result(
            cache_key, latest_bar, OHLCV_CACHE_TTL_SEC
        )
        if cached_payload is not None:
            cached_payload["market_baseline_buckets"] = [b.model_dump() for b in mkt_buckets]
            cached_payload["market_baseline_universe_size"] = universe_size
            cached_payload["market_baseline_updated_at"] = updated_at
            return BacktestReportResponse(**cached_payload)

        bt = compute_score_history_and_backtest(
            df=df_tf,
            timeframe=timeframe,
            style=style,
            market_df=mkt_tf,
            max_eval_points=85,
        )
        res = BacktestReportResponse(
            ticker=info.code,
            name=info.name,
            timeframe=timeframe,
            style=style,
            current_score=bt["current_score"],
            score_trend_summary=bt["score_trend_summary"],
            recent_checkpoints=bt["recent_checkpoints"],
            checkpoint_details=bt["checkpoint_details"],
            score_history=bt["score_history"],
            stock_buckets=bt["stock_buckets"],
            stock_trend_stats=bt["stock_trend_stats"],
            current_bucket_insight=bt["current_bucket_insight"],
            market_baseline_buckets=mkt_buckets,
            market_baseline_universe_size=universe_size,
            market_baseline_updated_at=updated_at,
            accuracy_summary=bt["accuracy_summary"],
            technique_rankings=bt["technique_rankings"],
        )
        set_cached_analysis_result(cache_key, latest_bar, res.model_dump())
        return res
    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/api/stocks/{ticker}/custom-analyze", response_model=CustomAnalyzeResponse)
def api_custom_analyze(ticker: str, req: CustomAnalyzeRequest):
    if not req.technique_ids:
        raise HTTPException(status_code=400, detail="최소 1개 이상의 기법을 선택해 주세요.")

    try:
        info, df_tf, mkt_tf, _ = _load_stock_and_market(ticker, req.timeframe, req.years)
        techs, _ = _evaluate_all_techniques(df_tf, market_df=mkt_tf)
        selected_set = set(req.technique_ids)
        selected_techs = [t for t in techs if t.id in selected_set]
        active = [t for t in selected_techs if t.status != "na" and t.score is not None]
        custom_score = (
            clamp_score(sum(t.score for t in active if t.score is not None) / len(active))
            if active
            else 50.0
        )

        bt = compute_score_history_and_backtest(
            df=df_tf,
            timeframe=req.timeframe,
            style="overall",
            market_df=mkt_tf,
            custom_technique_ids=req.technique_ids,
            max_eval_points=70,
        )

        if len(active) == 0:
            easy_summary = "선택하신 기법들이 현재 차트에서 아직 나타나지 않아(미감지) 기본 기준점수(50점)로 표시됩니다."
        elif custom_score >= 70:
            easy_summary = f"선택하신 {len(active)}개 기법의 평균 점수가 {custom_score:.1f}점(70점 이상)으로 긍정 신호가 강하게 모인 구간이에요."
        elif custom_score >= 55:
            easy_summary = f"선택하신 {len(active)}개 기법의 평균 점수가 {custom_score:.1f}점으로 오름 쪽 신호가 조금 더 많은 상태예요."
        elif custom_score >= 42:
            easy_summary = f"선택하신 {len(active)}개 기법의 평균 점수가 {custom_score:.1f}점으로 좋은 신호와 주의 신호가 비슷한 중립 구간이에요."
        else:
            easy_summary = f"선택하신 {len(active)}개 기법의 평균 점수가 {custom_score:.1f}점으로 내림 쪽 주의 신호가 더 많은 약세 구간이에요."

        return CustomAnalyzeResponse(
            stock=info,
            timeframe=req.timeframe,
            selected_count=len(selected_techs),
            active_count=len(active),
            custom_score=custom_score,
            easy_summary=easy_summary,
            selected_techniques=selected_techs,
            score_history=bt["score_history"],
            custom_buckets=bt["stock_buckets"],
            current_bucket_insight=bt["current_bucket_insight"],
            accuracy_summary=bt["accuracy_summary"],
        )
    except HTTPException:
        raise
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/api/stocks/compare", response_model=CompareResponse)
def api_compare_stocks(req: CompareRequest):
    if not req.tickers:
        raise HTTPException(status_code=400, detail="비교할 종목을 선택해 주세요.")
    unique_tickers = list(dict.fromkeys([t.strip().zfill(6) for t in req.tickers]))[:5]

    items: list[CompareStockItem] = []
    for code in unique_tickers:
        try:
            info, df_tf, mkt_tf, _ = _load_stock_and_market(code, req.timeframe, years=3)
            rep = analyze_stock(
                stock=info,
                df=df_tf,
                timeframe=req.timeframe,
                style=req.style,
                market_df=mkt_tf,
            )
            bt = compute_score_history_and_backtest(
                df=df_tf,
                timeframe=req.timeframe,
                style=req.style,
                market_df=mkt_tf,
                max_eval_points=60,
            )
            cur_b = next(
                (b for b in bt["stock_buckets"] if b.min_score <= rep.overall_score < b.max_score),
                bt["stock_buckets"][2],
            )
            items.append(
                CompareStockItem(
                    stock=info,
                    latest_close=rep.latest_close,
                    overall_score=rep.overall_score,
                    style_scores=rep.style_scores,
                    regime_tag=rep.regime_tag,
                    easy_headline=rep.easy_headline,
                    score_delta_4w=bt["score_delta_4w"],
                    recent_checkpoints=bt["recent_checkpoints"],
                    win_rate_20=cur_b.win_rate_20,
                    avg_return_20=cur_b.avg_return_20,
                    sample_count=cur_b.sample_count,
                    categories=rep.categories,
                )
            )
        except Exception:
            continue

    return CompareResponse(timeframe=req.timeframe, style=req.style, items=items)


@app.get("/api/market/scan-status", response_model=MarketScanStatusResponse)
def api_market_scan_status():
    cached = get_market_scan_cache()
    if cached is None:
        return MarketScanStatusResponse(
            universe_count=0,
            updated_at=None,
            baseline_samples=0,
            ready=False,
        )
    total_samples = sum(b.get("sample_count", 0) for b in cached.get("baseline_buckets", []))
    return MarketScanStatusResponse(
        universe_count=cached.get("universe_count", 0),
        updated_at=cached.get("updated_at"),
        baseline_samples=total_samples,
        ready=True,
    )


@app.post("/api/market/scan", response_model=MarketScanStatusResponse)
def api_run_market_scan(
    kospi_limit: int = Query(120, ge=20, le=200),
    kosdaq_limit: int = Query(80, ge=10, le=150),
):
    try:
        res = run_market_scan(kospi_limit=kospi_limit, kosdaq_limit=kosdaq_limit)
        total_samples = sum(b.get("sample_count", 0) for b in res.get("baseline_buckets", []))
        return MarketScanStatusResponse(
            universe_count=res["universe_count"],
            updated_at=res["updated_at"],
            baseline_samples=total_samples,
            ready=True,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.get("/api/market/leaderboard", response_model=LeaderboardResponse)
def api_market_leaderboard(
    technique_id: str = Query(..., description="50종 기법 ID"),
    limit: int = Query(100, ge=1, le=100),
):
    try:
        return get_leaderboard(technique_id=technique_id, limit=limit)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except KeyError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.get("/api/market/high-reliability-stocks", response_model=HighReliabilityStocksResponse)
def api_high_reliability_stocks(
    market: str = Query("KOSPI", pattern="^(KOSPI|KOSDAQ)$"),
    top_k: int = Query(10, ge=1, le=30),
    technique_id: str | None = Query(None, description="특정 기법 ID(선택)"),
    direction: str = Query("bullish", pattern="^(bullish|bearish)$"),
    min_score: float = Query(60.0, ge=40.0, le=90.0),
    max_bear_score: float = Query(45.0, ge=10.0, le=55.0),
    limit: int = Query(100, ge=1, le=300),
):
    try:
        return get_high_reliability_stocks(
            market=market,
            top_k=top_k,
            technique_id=technique_id or None,
            direction=direction,
            min_score=min_score,
            max_bear_score=max_bear_score,
            limit=limit,
        )
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except KeyError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/api/market/scan-market", response_model=MarketScanJobStatus)
def api_start_market_scan_job(
    market: str = Query("KOSPI", pattern="^(KOSPI|KOSDAQ)$"),
):
    try:
        return start_market_scan_job(market)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.get("/api/market/scan-market/status", response_model=MarketScanJobStatus)
def api_get_market_scan_job_status(
    market: str = Query("KOSPI", pattern="^(KOSPI|KOSDAQ)$"),
):
    try:
        return get_market_scan_job_status(market)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.get("/api/market/batch-status", response_model=AutoBatchStatus)
def api_market_batch_status():
    return get_daily_batch_status()


@app.get("/api/market/today-highlights", response_model=TodayHighlightsResponse)
def api_today_highlights(limit: int = Query(10, ge=1, le=20)):
    try:
        return get_today_highlights(limit=limit)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.get("/api/market/well-fitting-stocks", response_model=WellFittingStocksResponse)
def api_well_fitting_stocks(
    market: str = Query("KOSPI", pattern="^(KOSPI|KOSDAQ)$"),
    technique_id: str | None = Query(None, description="50종 기법 ID"),
    sort_by: str = Query("hits", pattern="^(hits|rate|reliability)$"),
    signal_filter: str = Query("all", pattern="^(all|bullish|bearish)$"),
    exclude_na: bool = Query(False, description="현재 미감지 종목 제외 여부"),
    limit: int = Query(100, ge=1, le=300),
):
    try:
        return get_well_fitting_stocks(
            market=market,
            technique_id=technique_id or None,
            sort_by=sort_by,
            signal_filter=signal_filter,
            exclude_na=exclude_na,
            limit=limit,
        )
    except KeyError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/api/analytics/visit", response_model=VisitorStatsResponse)
def api_record_visit(request: Request, req: VisitRecordRequest | None = None):
    raw_id = (req.client_id if req and req.client_id else None) or (
        f"{request.client.host if request.client else 'unknown'}|{request.headers.get('user-agent', '')}"
    )
    visitor_hash = hashlib.sha256(raw_id.encode("utf-8")).hexdigest()[:24]
    return record_visit_and_get_stats(visitor_hash)


@app.get("/api/analytics/visitors", response_model=VisitorStatsResponse)
def api_get_visitors():
    return get_visitor_stats()


@app.post("/api/contact", response_model=ContactMessageResponse)
def api_submit_contact(req: ContactMessageRequest):
    if not req.name.strip() or not req.email.strip() or not req.message.strip():
        raise HTTPException(status_code=400, detail="이름, 이메일, 문의 내용을 모두 입력해 주세요.")
    msg_id = save_contact_message(
        name=req.name,
        email=req.email,
        subject=req.subject or "일반 문의",
        message=req.message,
    )
    return ContactMessageResponse(
        ok=True,
        id=msg_id,
        message="문의가 정상적으로 접수되었습니다. 확인 후 답변드리겠습니다.",
    )
