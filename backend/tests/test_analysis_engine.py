import numpy as np
import pandas as pd

from app.analysis.candles import evaluate_candle_techniques
from app.analysis.engine import analyze_stock
from app.analysis.patterns_continuation import evaluate_continuation_patterns
from app.analysis.patterns_reversal import evaluate_reversal_patterns
from app.models.schemas import StockInfo


def _make_trend_df(direction: str = "up", periods: int = 160) -> pd.DataFrame:
    dates = pd.date_range("2026-01-01", periods=periods, freq="B")
    base = 50000.0
    if direction == "up":
        closes = np.linspace(base, base * 1.45, periods) + np.sin(np.arange(periods) * 0.3) * 600
        vols = np.linspace(1_000_000, 1_800_000, periods)
    else:
        closes = np.linspace(base * 1.45, base, periods) + np.sin(np.arange(periods) * 0.3) * 600
        vols = np.linspace(1_800_000, 900_000, periods)

    opens = np.roll(closes, 1)
    opens[0] = closes[0] * 0.995
    highs = np.maximum(opens, closes) * 1.012
    lows = np.minimum(opens, closes) * 0.988
    return pd.DataFrame(
        {
            "Open": opens,
            "High": highs,
            "Low": lows,
            "Close": closes,
            "Volume": vols,
        },
        index=dates,
    )


def test_50_techniques_and_directional_sanity():
    stock = StockInfo(code="005930", name="삼성전자", market="KOSPI")
    df_up = _make_trend_df("up")
    df_dn = _make_trend_df("down")
    mkt_up = _make_trend_df("up")

    rep_up = analyze_stock(stock, df_up, timeframe="D", style="overall", market_df=mkt_up)
    rep_dn = analyze_stock(stock, df_dn, timeframe="D", style="overall", market_df=mkt_up)

    assert len(rep_up.techniques) == 50
    assert len(rep_dn.techniques) == 50
    assert len(rep_up.categories) == 7
    assert len({t.id for t in rep_up.techniques}) == 50

    for tech in rep_up.techniques:
        if tech.status != "na":
            assert tech.score is not None
            assert 0.0 <= tech.score <= 100.0
        else:
            assert tech.score is None
        assert len(tech.summary_easy) > 10
        assert len(tech.up_condition) > 10
        assert len(tech.down_condition) > 10

    assert rep_up.overall_score > rep_dn.overall_score + 15.0
    assert set(rep_up.style_scores.keys()) == {"overall", "scalp", "swing", "long"}
    assert set(rep_up.style_reasons.keys()) == {"overall", "scalp", "swing", "long"}
    assert len(rep_up.what_if_scenarios) == 4
    assert rep_up.what_if_scenarios[0].projected_score >= rep_up.what_if_scenarios[-1].projected_score
    assert len(rep_up.overlays["sma20"]) > 50
    assert "vwap20" in rep_up.overlays and "supertrend" in rep_up.overlays
    assert set(["support", "resistance", "poc"]).issubset(set(rep_up.key_levels.keys()))


def test_double_bottom_and_cup_handle_detection():
    # Construct synthetic W-bottom breaking above neckline
    w_prices = (
        list(np.linspace(12000, 10000, 12))
        + list(np.linspace(10000, 11200, 10))
        + list(np.linspace(11200, 10050, 10))
        + list(np.linspace(10050, 11800, 10))
    )
    dates = pd.date_range("2026-01-01", periods=len(w_prices), freq="B")
    df_w = pd.DataFrame(
        {
            "Open": w_prices,
            "High": [p * 1.01 for p in w_prices],
            "Low": [p * 0.99 for p in w_prices],
            "Close": w_prices,
            "Volume": [100000] * (len(w_prices) - 1) + [250000],
        },
        index=dates,
    )
    rev = {t.id: t for t in evaluate_reversal_patterns(df_w)}
    assert rev["rev_double_bottom"].status == "bullish"
    assert rev["rev_double_bottom"].score is not None
    assert rev["rev_double_bottom"].score >= 75.0

    # Construct synthetic Cup & Handle breakout
    cup = (
        list(np.linspace(10000, 8000, 20))
        + list(np.linspace(8000, 8050, 15))
        + list(np.linspace(8050, 9950, 20))
        + list(np.linspace(9950, 9400, 6))
        + [9700, 10200]
    )
    dates_c = pd.date_range("2026-01-01", periods=len(cup), freq="B")
    df_c = pd.DataFrame(
        {
            "Open": cup,
            "High": [p * 1.005 for p in cup],
            "Low": [p * 0.995 for p in cup],
            "Close": cup,
            "Volume": [100000] * (len(cup) - 1) + [260000],
        },
        index=dates_c,
    )
    cont = {t.id: t for t in evaluate_continuation_patterns(df_c)}
    assert cont["cont_cup_handle"].status == "bullish"
    assert cont["cont_cup_handle"].score is not None
    assert cont["cont_cup_handle"].score >= 80.0


def test_candle_bullish_engulfing_and_three_soldiers_detection():
    dates = pd.date_range("2026-01-01", periods=10, freq="B")
    opens = [1000, 990, 975, 960, 945, 930, 920, 900, 940, 980]
    closes = [990, 975, 960, 945, 930, 915, 902, 945, 982, 1020]
    highs = [max(o, c) + 5 for o, c in zip(opens, closes)]
    lows = [min(o, c) - 5 for o, c in zip(opens, closes)]
    df = pd.DataFrame(
        {"Open": opens, "High": highs, "Low": lows, "Close": closes, "Volume": [100000] * 10},
        index=dates,
    )
    candles = evaluate_candle_techniques(df)
    by_id = {c.id: c for c in candles}
    assert by_id["candle_three_soldiers_crows"].status == "bullish"
    assert by_id["candle_three_soldiers_crows"].score is not None
    assert by_id["candle_three_soldiers_crows"].score >= 80.0


def test_market_breadth_net_advances_branch():
    stock = StockInfo(code="000660", name="SK하이닉스", market="KOSPI")
    df = _make_trend_df("up", periods=100)
    mkt = _make_trend_df("up", periods=100)
    mkt["NetAdvances"] = np.linspace(5, 25, 100)

    rep = analyze_stock(stock, df, timeframe="D", style="swing", market_df=mkt)
    breadth = next(t for t in rep.techniques if t.id == "vol_market_breadth")
    assert breadth.score is not None
    assert breadth.score > 60.0
    assert "mcclellan_osc" in breadth.metrics
