from datetime import timedelta
from typing import Dict, List, Optional, Tuple
import pandas as pd

from app.analysis.candles import evaluate_candle_techniques
from app.analysis.helpers import fmt_pct, fmt_price
from app.analysis.indicators import (
    bollinger_bands,
    clamp_score,
    ichimoku,
    keltner_channels,
    rolling_vwap,
    sma,
    supertrend,
)
from app.analysis.momentum import evaluate_momentum_techniques
from app.analysis.patterns_continuation import evaluate_continuation_patterns
from app.analysis.patterns_reversal import evaluate_reversal_patterns
from app.analysis.structure import evaluate_structure_techniques
from app.analysis.trend import evaluate_trend_techniques
from app.analysis.volatility_volume import evaluate_volatility_volume_techniques
from app.models.schemas import (
    AnalysisReportResponse,
    CategorySummary,
    OverlayPoint,
    StockInfo,
    TechniqueResult,
    Timeframe,
    TradingStyle,
    WhatIfScenario,
)

# Sharply differentiated weight profiles so Overall / Scalp / Swing / Long
# genuinely reflect their distinct observation horizons and remain mathematically
# aligned with the 50 displayed technique cards.
STYLE_WEIGHTS: Dict[TradingStyle, Dict[str, float]] = {
    "overall": {},
    "scalp": {
        "vol_vwap": 3.0,
        "vol_mfi": 2.6,
        "vol_obv": 2.2,
        "vol_bollinger": 2.6,
        "vol_keltner": 2.4,
        "vol_atr": 1.8,
        "mom_stochastic": 2.8,
        "mom_williams_r": 2.6,
        "mom_roc": 2.6,
        "mom_cci": 2.4,
        "mom_rsi": 1.8,
        "candle_engulfing": 2.6,
        "candle_hammer_shooting": 2.4,
        "candle_piercing_dark_cloud": 2.2,
        "candle_three_soldiers_crows": 2.2,
        "candle_doji": 1.6,
        "cont_flag": 2.4,
        "cont_pennant": 2.4,
        "rev_v_reversal": 2.2,
        "rev_island_reversal": 2.0,
        "trend_parabolic_sar": 2.0,
        "trend_aroon": 1.8,
        "struct_support_resistance": 1.6,
        # De-emphasize slow macro theories for short-term trading
        "trend_sma_ema": 0.4,
        "trend_ma_cross": 0.4,
        "trend_ichimoku": 0.3,
        "struct_dow": 0.2,
        "struct_elliott": 0.0,
        "struct_wyckoff": 0.1,
        "struct_gann": 0.0,
        "struct_fibonacci": 0.3,
        "rev_rounding_bottom": 0.0,
        "cont_cup_handle": 0.1,
        "vol_market_breadth": 0.4,
    },
    "swing": {
        "trend_macd": 2.6,
        "trend_ichimoku": 2.5,
        "trend_supertrend": 2.5,
        "trend_adx_dmi": 2.2,
        "trend_ma_cross": 2.2,
        "trend_sma_ema": 1.6,
        "mom_rsi": 2.4,
        "mom_divergence": 2.6,
        "vol_bollinger": 2.2,
        "vol_obv": 2.0,
        "vol_vwap": 1.6,
        "vol_atr": 1.4,
        "struct_support_resistance": 2.6,
        "struct_fibonacci": 2.5,
        "struct_volume_profile": 2.4,
        "struct_wyckoff": 2.0,
        "rev_inv_head_shoulders": 2.6,
        "rev_double_bottom": 2.6,
        "rev_head_shoulders": 2.4,
        "rev_double_top": 2.4,
        "cont_sym_triangle": 2.4,
        "cont_asc_desc_triangle": 2.5,
        "cont_wedge": 2.4,
        "cont_rectangle": 2.2,
        "candle_star": 2.2,
        "candle_engulfing": 2.0,
        "candle_doji": 0.4,
        "mom_williams_r": 0.5,
        "struct_gann": 0.2,
    },
    "long": {
        "struct_dow": 3.2,
        "struct_wyckoff": 3.2,
        "struct_volume_profile": 2.8,
        "struct_support_resistance": 2.4,
        "struct_fibonacci": 2.0,
        "struct_elliott": 1.6,
        "rev_rounding_bottom": 3.0,
        "rev_triple_top_bottom": 2.6,
        "cont_cup_handle": 3.2,
        "trend_sma_ema": 3.0,
        "trend_ma_cross": 3.0,
        "trend_ichimoku": 2.6,
        "trend_adx_dmi": 2.2,
        "trend_macd": 2.0,
        "vol_obv": 2.8,
        "vol_market_breadth": 2.8,
        "mom_divergence": 2.2,
        "mom_rsi": 1.4,
        # Ignore ultra-short noisy indicators for long-term view
        "mom_stochastic": 0.0,
        "mom_williams_r": 0.0,
        "mom_cci": 0.2,
        "mom_roc": 0.2,
        "vol_vwap": 0.4,
        "candle_doji": 0.0,
        "candle_harami": 0.0,
        "candle_hammer_shooting": 0.2,
        "candle_piercing_dark_cloud": 0.2,
        "rev_v_reversal": 0.2,
        "cont_flag": 0.2,
        "cont_pennant": 0.2,
        "trend_parabolic_sar": 0.4,
    },
}


def compute_weighted_score(
    techniques: List[TechniqueResult], style: TradingStyle
) -> float:
    weights_map = STYLE_WEIGHTS.get(style, {})
    total_w = 0.0
    weighted_sum = 0.0
    for tech in techniques:
        if tech.status == "na" or tech.score is None:
            continue
        w = weights_map.get(tech.id, 1.0)
        if w <= 0:
            continue
        weighted_sum += tech.score * w
        total_w += w
    if total_w == 0:
        return 50.0
    return clamp_score(weighted_sum / total_w)


def _summarize_categories(
    techniques: List[TechniqueResult], style: TradingStyle = "overall"
) -> List[CategorySummary]:
    weights_map = STYLE_WEIGHTS.get(style, {})
    grouped: Dict[str, List[TechniqueResult]] = {}
    names: Dict[str, str] = {}
    for t in techniques:
        grouped.setdefault(t.category_key, []).append(t)
        names[t.category_key] = t.category

    summaries: List[CategorySummary] = []
    for key, items in grouped.items():
        active = [t for t in items if t.status != "na" and t.score is not None]
        if not active:
            summaries.append(
                CategorySummary(
                    key=key,
                    name=names[key],
                    score=None,
                    active_count=0,
                    total_count=len(items),
                    easy_comment="최근 봉에서 특이 패턴이 출현하지 않아(미감지) 종합 지수를 희석하지 않도록 제외했어요.",
                )
            )
            continue

        w_sum = 0.0
        s_sum = 0.0
        for t in active:
            w = weights_map.get(t.id, 1.0)
            if w > 0 and t.score is not None:
                s_sum += t.score * w
                w_sum += w
        avg = (
            clamp_score(s_sum / w_sum)
            if w_sum > 0
            else clamp_score(sum(t.score for t in active if t.score is not None) / len(active))
        )

        if avg >= 70:
            comment = "이 분야 지표들이 대부분 70점 이상으로, 최근 가격 흐름이 평균보다 위쪽에 잘 자리 잡고 있어요."
        elif avg >= 55:
            comment = "오름 쪽 점수가 조금 더 많지만, 주요 평균 가격선 위에 잘 버티는지도 함께 살펴보세요."
        elif avg >= 42:
            comment = "좋은 신호와 주의 신호가 5:5 정도로 팽팽하게 맞서 균형을 이루는 구간이에요."
        else:
            comment = "주요 평균 가격선이나 바닥선 아래에 있어 내림 쪽 힘이 더 크게 반영된 상태예요."
        summaries.append(
            CategorySummary(
                key=key,
                name=names[key],
                score=avg,
                active_count=len(active),
                total_count=len(items),
                easy_comment=comment,
            )
        )
    return summaries


def _explain_style_scores(
    techniques: List[TechniqueResult], style_scores: Dict[str, float]
) -> Dict[str, str]:
    """Generate 1-line beginner-friendly reason for each style's score."""
    reasons: Dict[str, str] = {}
    style_labels = {
        "overall": "종합 흐름",
        "scalp": "단기(며칠~2주)",
        "swing": "중기(2주~2달)",
        "long": "장기(수개월+)",
    }
    for st_key, lbl in style_labels.items():
        w_map = STYLE_WEIGHTS.get(st_key, {})
        scored = [
            (t, w_map.get(t.id, 1.0))
            for t in techniques
            if t.status != "na" and t.score is not None and w_map.get(t.id, 1.0) > 0
        ]
        if not scored:
            reasons[st_key] = f"{lbl} 점수는 활성 지표 기준 중립(50점)입니다."
            continue
        best = max(scored, key=lambda pair: (pair[0].score or 50.0) * pair[1])
        worst = min(scored, key=lambda pair: (pair[0].score or 50.0) / max(0.5, pair[1]))
        sc = style_scores[st_key]
        if sc >= 62:
            reasons[st_key] = (
                f"{lbl}({sc:.0f}점)은 비중이 큰 '{best[0].name}'({best[0].score:.0f}점) 등이 평균을 끌어올린 결과예요."
            )
        elif sc <= 44:
            reasons[st_key] = (
                f"{lbl}({sc:.0f}점)은 비중이 큰 '{worst[0].name}'({worst[0].score:.0f}점) 점수가 낮게 반영된 결과예요."
            )
        else:
            reasons[st_key] = (
                f"{lbl}({sc:.0f}점)은 '{best[0].name}'({best[0].score:.0f}점) 강점과 '{worst[0].name}'({worst[0].score:.0f}점) 약점이 엇갈린 상태예요."
            )
    return reasons


def _determine_regime_and_headline(
    overall_score: float,
    techniques: List[TechniqueResult],
    stock_name: str,
) -> Tuple[str, str]:
    by_id = {t.id: t for t in techniques}
    rsi_val = float(by_id["mom_rsi"].metrics.get("rsi14", 50.0)) if "mom_rsi" in by_id else 50.0
    squeeze = bool(by_id["vol_keltner"].metrics.get("ttm_squeeze", False)) if "vol_keltner" in by_id else False

    if rsi_val >= 74 and overall_score >= 65:
        return (
            "상승 힘 우세 · 단기 과열 구간",
            f"{stock_name}은(는) 차트 점수({overall_score:.0f}점)가 높지만 단기 과열 온도계(RSI)가 {rsi_val:.0f}점(기준 70점 이상)으로 높아, 최근 빠르게 오른 뒤 숨 고르기가 나올 수 있는 구간이에요.",
        )
    if overall_score >= 75:
        return (
            "상승 흐름 우위 (75점↑)",
            f"{stock_name}은(는) 추세·패턴·거래량 점수가 고르게 높아(종합 {overall_score:.0f}점) 현재 차트 모양이 평균보다 탄탄한 구간이에요.",
        )
    if squeeze and overall_score >= 52:
        return (
            "가격 변동 폭 축소 (모아가는 중)",
            f"{stock_name}은(는) 최근 위아래 주가 흔들림이 평소보다 크게 줄어든 상태(종합 {overall_score:.0f}점)예요. 거래량이 늘어나는 쪽으로 움직임이 커질 수 있는지 지켜보는 구간입니다.",
        )
    if overall_score >= 58:
        return (
            "완만한 양호 · 위쪽 우세",
            f"{stock_name}은(는) 긍정 신호가 조금 더 많은 상태(종합 {overall_score:.0f}점)예요. 과거에 자주 막혔던 천장 가격(저항선)을 넘어서는지 비교해 볼 수 있어요.",
        )
    if overall_score >= 43:
        return (
            "오르내림 팽팽 · 중립 구간",
            f"{stock_name}은(는) 좋은 신호와 주의 신호가 비슷하게 맞선 상태(종합 {overall_score:.0f}점)로, 뚜렷한 한쪽 쏠림 없이 박스 안에서 움직이고 있어요.",
        )
    if rsi_val <= 32:
        return (
            "단기 많이 내림(과매도) · 약세 주의",
            f"{stock_name}은(는) 최근 하락 압력이 커(종합 {overall_score:.0f}점), 단기 온도계(RSI {rsi_val:.0f}점)가 30점 근처의 '단기 과매도(많이 내린 구간)'에 들어온 상태예요.",
        )
    return (
        "차트 약세 · 바닥 확인 구간",
        f"{stock_name}은(는) 주요 평균 가격선과 바닥선(지지선) 아래에 있어(종합 {overall_score:.0f}점) 하락 쪽 힘이 더 크게 계산된 구간이에요.",
    )


def _evaluate_all_techniques(
    df: pd.DataFrame, market_df: Optional[pd.DataFrame] = None
) -> Tuple[List[TechniqueResult], Dict[str, float]]:
    struct_techs, key_levels = evaluate_structure_techniques(df)
    rev_techs = evaluate_reversal_patterns(df)
    cont_techs = evaluate_continuation_patterns(df)
    candle_techs = evaluate_candle_techniques(df)
    trend_techs = evaluate_trend_techniques(df)
    mom_techs = evaluate_momentum_techniques(df)
    vol_techs = evaluate_volatility_volume_techniques(df, market_df=market_df)
    all_techs = (
        struct_techs
        + rev_techs
        + cont_techs
        + candle_techs
        + trend_techs
        + mom_techs
        + vol_techs
    )
    return all_techs, key_levels


def _simulate_what_if(
    df: pd.DataFrame,
    market_df: Optional[pd.DataFrame],
    style: TradingStyle,
    base_score: float,
) -> List[WhatIfScenario]:
    last_close = float(df["Close"].iloc[-1])
    avg_vol20 = float(df["Volume"].rolling(20, min_periods=1).mean().iloc[-1])
    next_dt = df.index[-1] + timedelta(days=1)

    scenarios_spec = [
        ("강한 상승 가정 (+5% · 거래량 2배)", 0.05, 2.0),
        ("완만한 반등 가정 (+2% · 거래량 1.5배)", 0.02, 1.5),
        ("소폭 하락 가정 (-2% · 평균 거래량)", -0.02, 1.0),
        ("큰 폭 하락 가정 (-5% · 거래량 1.5배)", -0.05, 1.5),
    ]

    out: List[WhatIfScenario] = []
    for label, pct, vol_mult in scenarios_spec:
        target_price = round(last_close * (1.0 + pct), 1)
        sim_open = last_close
        sim_high = max(sim_open, target_price) * 1.003
        sim_low = min(sim_open, target_price) * 0.997
        sim_vol = max(1.0, avg_vol20 * vol_mult)

        sim_row = pd.DataFrame(
            {
                "Open": [sim_open],
                "High": [sim_high],
                "Low": [sim_low],
                "Close": [target_price],
                "Volume": [sim_vol],
            },
            index=pd.DatetimeIndex([next_dt]),
        )
        df_sim = pd.concat([df, sim_row])
        sim_techs, _ = _evaluate_all_techniques(df_sim, market_df=market_df)
        proj_score = compute_weighted_score(sim_techs, style)
        delta = round(proj_score - base_score, 1)
        sign = "+" if delta > 0 else ""

        if delta >= 3.0:
            exp = f"예시 가격 {fmt_price(target_price)}({fmt_pct(pct*100)})를 넣어 계산하면 여러 공식 점수가 올라 종합 점수가 {sign}{delta:.1f}점 높아집니다."
        elif delta <= -3.0:
            exp = f"예시 가격 {fmt_price(target_price)}({fmt_pct(pct*100)})를 넣어 계산하면 지지선 이탈 등이 반영돼 종합 점수가 {delta:.1f}점 낮아집니다."
        else:
            exp = f"예시 가격 {fmt_price(target_price)}({fmt_pct(pct*100)})를 넣어 계산해도 큰 추세 변화가 작아 점수는 {sign}{delta:.1f}점 내외로 비슷합니다."

        out.append(
            WhatIfScenario(
                label=label,
                target_price=target_price,
                price_change_pct=round(pct * 100, 1),
                volume_multiplier=vol_mult,
                projected_score=proj_score,
                score_delta=delta,
                explanation=exp,
            )
        )
    return out


def _build_overlays(df: pd.DataFrame) -> Dict[str, List[OverlayPoint]]:
    close = df["Close"]
    sma5_s = sma(close, 5)
    sma20_s = sma(close, 20)
    sma60_s = sma(close, 60)
    sma120_s = sma(close, 120)
    bb_u, _, bb_l = bollinger_bands(close, 20, 2.0)
    kc_u, _, kc_l = keltner_channels(df, 20, 20, 1.5)
    vwap_s = rolling_vwap(df, 20)
    st_line, _ = supertrend(df)
    ichi = ichimoku(df)

    def _to_points(series: pd.Series) -> List[OverlayPoint]:
        pts: List[OverlayPoint] = []
        for idx, val in series.items():
            if pd.notna(val):
                pts.append(OverlayPoint(time=idx.strftime("%Y-%m-%d"), value=round(float(val), 1)))
        return pts

    return {
        "sma5": _to_points(sma5_s),
        "sma20": _to_points(sma20_s),
        "sma60": _to_points(sma60_s),
        "sma120": _to_points(sma120_s),
        "bb_upper": _to_points(bb_u),
        "bb_lower": _to_points(bb_l),
        "kc_upper": _to_points(kc_u),
        "kc_lower": _to_points(kc_l),
        "vwap20": _to_points(vwap_s),
        "supertrend": _to_points(st_line),
        "ichi_span_a": _to_points(ichi["span_a"]),
        "ichi_span_b": _to_points(ichi["span_b"]),
    }


def analyze_stock(
    stock: StockInfo,
    df: pd.DataFrame,
    timeframe: Timeframe,
    style: TradingStyle = "overall",
    market_df: Optional[pd.DataFrame] = None,
) -> AnalysisReportResponse:
    """Run full 50-technique scoring, style aggregation, overlays, and What-If simulation."""
    if df is None or len(df) < 10:
        raise ValueError("분석을 위한 차트 데이터(최소 10개 봉 이상)가 부족합니다.")

    techniques, key_levels = _evaluate_all_techniques(df, market_df=market_df)
    style_scores = {
        "overall": compute_weighted_score(techniques, "overall"),
        "scalp": compute_weighted_score(techniques, "scalp"),
        "swing": compute_weighted_score(techniques, "swing"),
        "long": compute_weighted_score(techniques, "long"),
    }
    style_reasons = _explain_style_scores(techniques, style_scores)
    active_score = style_scores[style]
    categories = _summarize_categories(techniques, style=style)
    regime_tag, easy_headline = _determine_regime_and_headline(
        active_score, techniques, stock.name
    )

    weights_map = STYLE_WEIGHTS.get(style, {})
    scored_items = [
        t for t in techniques
        if t.score is not None and t.status != "na" and weights_map.get(t.id, 1.0) > 0
    ]
    top_bullish = sorted(
        scored_items,
        key=lambda x: (x.score or 0.0) * weights_map.get(x.id, 1.0),
        reverse=True,
    )[:3]
    top_risk = sorted(
        scored_items,
        key=lambda x: (x.score or 100.0) / max(0.5, weights_map.get(x.id, 1.0)),
    )[:3]

    bullish_factors = [
        f"{t.name} ({t.score:.0f}점): {t.summary_easy}" for t in top_bullish
    ]
    risk_factors = [
        f"{t.name} ({t.score:.0f}점): {t.down_condition}" for t in top_risk
    ]

    what_if = _simulate_what_if(df, market_df=market_df, style=style, base_score=active_score)
    overlays = _build_overlays(df)

    by_id = {t.id: t for t in techniques}
    if "struct_fibonacci" in by_id:
        fib_m = by_id["struct_fibonacci"].metrics
        for k in ("fib_382", "fib_500", "fib_618"):
            if k in fib_m:
                key_levels[k] = float(fib_m[k])

    return AnalysisReportResponse(
        stock=stock,
        timeframe=timeframe,
        style=style,
        as_of=df.index[-1].strftime("%Y-%m-%d"),
        latest_close=float(df["Close"].iloc[-1]),
        overall_score=active_score,
        style_scores=style_scores,
        style_reasons=style_reasons,
        regime_tag=regime_tag,
        easy_headline=easy_headline,
        bullish_factors=bullish_factors,
        risk_factors=risk_factors,
        what_if_scenarios=what_if,
        categories=categories,
        techniques=techniques,
        overlays=overlays,
        key_levels=key_levels,
    )
