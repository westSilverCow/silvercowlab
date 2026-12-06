import numpy as np
import pandas as pd

from app.analysis.backtest import compute_score_history_and_backtest
from app.analysis.screener import (
    _aggregate_market_buckets,
    _aggregate_technique_reliability,
    get_high_reliability_stocks,
    get_well_fitting_stocks,
)


def _make_wave_df(periods: int = 180) -> pd.DataFrame:
    dates = pd.date_range("2025-06-01", periods=periods, freq="B")
    t = np.arange(periods, dtype=float)
    closes = 50000.0 + t * 110.0 + np.sin(t * 0.22) * 3200.0
    opens = np.roll(closes, 1)
    opens[0] = closes[0] * 0.995
    highs = np.maximum(opens, closes) * 1.015
    lows = np.minimum(opens, closes) * 0.985
    vols = 1_000_000 + np.abs(np.cos(t * 0.15)) * 800_000
    return pd.DataFrame(
        {"Open": opens, "High": highs, "Low": lows, "Close": closes, "Volume": vols},
        index=dates,
    )


def test_backtest_history_and_custom_combo():
    df = _make_wave_df(180)
    res = compute_score_history_and_backtest(
        df=df, timeframe="D", style="swing", max_eval_points=35
    )

    assert len(res["score_history"]) >= 25
    assert res["score_history"][0].next_week_return_pct is not None
    assert res["score_history"][0].direction_match in {"hit", "miss", "neutral"}
    assert res["score_history"][-1].next_week_return_pct is None
    assert res["score_history"][-1].direction_match is None
    assert res["accuracy_summary"].hit_count + res["accuracy_summary"].miss_count == res["accuracy_summary"].total_judged
    assert len(res["technique_rankings"]) == 50
    assert res["technique_rankings"][0].rank == 1
    assert res["technique_rankings"][-1].rank == 50
    assert set(res["recent_checkpoints"].keys()) == {"1달 전", "3주 전", "2주 전", "1주 전", "현재"}
    assert len(res["checkpoint_details"]) == 5
    assert res["checkpoint_details"][0].next_week_return_pct is not None
    assert res["checkpoint_details"][-1].next_week_return_pct is None
    assert len(res["checkpoint_details"][-1].reasons) >= 1
    assert len(res["stock_buckets"]) == 4
    assert sum(b.sample_count for b in res["stock_buckets"]) > 0
    assert len(res["stock_trend_stats"]) == 2
    assert 0.0 <= res["current_score"] <= 100.0

    # Custom subset evaluation
    res_custom = compute_score_history_and_backtest(
        df=df,
        timeframe="D",
        style="overall",
        custom_technique_ids=["trend_sma_ema", "mom_rsi", "vol_bollinger"],
        max_eval_points=25,
    )
    assert len(res_custom["score_history"]) >= 20
    assert 0.0 <= res_custom["current_score"] <= 100.0


def test_aggregate_market_buckets():
    obs1 = {
        "80~100점 (강세)": [{"r5": 2.0, "r20": 6.0, "r60": 12.0, "mdd20": -1.5}],
        "60~79점 (우위)": [],
        "40~59점 (중립)": [{"r5": -1.0, "r20": -2.0, "r60": 1.0, "mdd20": -4.0}],
        "0~39점 (약세)": [],
    }
    obs2 = {
        "80~100점 (강세)": [{"r5": 1.0, "r20": -2.0, "r60": 4.0, "mdd20": -3.0}],
        "60~79점 (우위)": [],
        "40~59점 (중립)": [],
        "0~39점 (약세)": [],
    }
    buckets = _aggregate_market_buckets([obs1, obs2])
    assert len(buckets) == 4
    top_b = buckets[0]
    assert top_b.sample_count == 2
    assert top_b.win_rate_20 == 50.0
    assert top_b.avg_return_20 == 2.0


def test_aggregate_technique_reliability_and_screener_ranking(monkeypatch):
    meta = [
        {"id": "tech_a", "name": "기법 A", "category": "1. 구조"},
        {"id": "tech_b", "name": "기법 B", "category": "2. 추세"},
    ]
    obs = [
        {
            "tech_a": {"bull_total": 10, "bull_hit": 8, "bull_rets": [2.0] * 10, "bear_total": 0, "bear_hit": 0, "bear_rets": []},
            "tech_b": {"bull_total": 10, "bull_hit": 4, "bull_rets": [-1.0] * 10, "bear_total": 0, "bear_hit": 0, "bear_rets": []},
        }
    ]
    rel = _aggregate_technique_reliability(meta, obs)
    assert rel[0]["id"] == "tech_a"
    assert rel[0]["rank"] == 1
    assert rel[0]["hit_rate"] == 80.0

    fake_cache = {
        "updated_at": "2026-12-03 23:00",
        "universe_count": 2,
        "tech_meta": meta,
        "technique_reliability": rel,
        "stock_snapshots": [
            {
                "code": "005930",
                "name": "삼성전자",
                "market": "KOSPI",
                "close": 200000,
                "overall_score": 72.0,
                "tech_scores": {"tech_a": [85.0, "강세 우위"], "tech_b": [50.0, "중립"]},
            },
            {
                "code": "000660",
                "name": "SK하이닉스",
                "market": "KOSPI",
                "close": 300000,
                "overall_score": 40.0,
                "tech_scores": {"tech_a": [35.0, "약세 주의"], "tech_b": [70.0, "양호"]},
            },
        ],
    }
    monkeypatch.setattr("app.analysis.screener.get_market_cache_for_exchange", lambda m: fake_cache)
    monkeypatch.setattr("app.analysis.screener._select_market_universe", lambda m: [])
    res = get_high_reliability_stocks(market="KOSPI", top_k=1, direction="bullish")
    assert len(res.stocks) == 1
    assert res.stocks[0].code == "005930"
    assert res.stocks[0].matched_count == 1
    res_bear = get_high_reliability_stocks(market="KOSPI", top_k=1, direction="bearish")
    assert len(res_bear.stocks) == 1
    assert res_bear.stocks[0].code == "000660"

    # Also test per-technique company ranking sorted by hit_count descending
    fake_cache["stock_snapshots"][0]["tech_perf"] = {"tech_a": [11, 14, 7, 9, 4, 5]}
    fake_cache["stock_snapshots"][1]["tech_perf"] = {"tech_a": [13, 15, 8, 9, 5, 6]}
    wf = get_well_fitting_stocks(market="KOSPI", technique_id="tech_a", sort_by="hits")
    assert wf.entries[0].code == "000660"
    assert wf.entries[0].hit_count == 13
    assert wf.entries[1].code == "005930"
    assert wf.entries[1].hit_count == 11

    # Exclude currently undetected (N/A) stock
    del fake_cache["stock_snapshots"][1]["tech_scores"]["tech_a"]
    wf_active = get_well_fitting_stocks(
        market="KOSPI", technique_id="tech_a", sort_by="hits", exclude_na=True
    )
    assert len(wf_active.entries) == 1
    assert wf_active.entries[0].code == "005930"
