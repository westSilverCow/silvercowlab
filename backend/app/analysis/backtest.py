from typing import Dict, List, Optional, Tuple
import numpy as np
import pandas as pd

from app.analysis.engine import STYLE_WEIGHTS, _evaluate_all_techniques, compute_weighted_score
from app.analysis.helpers import fmt_price
from app.analysis.indicators import clamp_score
from app.models.schemas import (
    BacktestBucketStats,
    CheckpointDetail,
    DirectionAccuracySummary,
    ScoreHistoryPoint,
    TechniqueAccuracyRank,
    TechniqueResult,
    Timeframe,
    TradingStyle,
    TrendStats,
)

BULL_ACCURACY_CUTOFF = 60.0
BEAR_ACCURACY_CUTOFF = 45.0

SCORE_BUCKETS: List[Tuple[str, float, float]] = [
    ("80~100점 (강세)", 80.0, 100.1),
    ("60~79점 (우위)", 60.0, 80.0),
    ("40~59점 (중립)", 40.0, 60.0),
    ("0~39점 (약세)", 0.0, 40.0),
]


def _bar_horizons(timeframe: Timeframe) -> Tuple[int, int, int]:
    """Return (short, mid, long) forward bar horizons appropriate for timeframe."""
    if timeframe == "D":
        return 5, 20, 60
    if timeframe == "W":
        return 2, 8, 24
    return 1, 3, 6


def _next_week_realized_return(
    df: pd.DataFrame, idx: int, timeframe: Timeframe
) -> Tuple[Optional[float], Optional[float], Optional[str]]:
    """Measure actual price % change roughly 1 week (or 1 bar for W/M) after bar idx."""
    n = len(df)
    if idx < 0 or idx >= n - 1:
        return None, None, None

    cur_close = float(df["Close"].iloc[idx])
    if cur_close <= 0:
        return None, None, None

    if timeframe == "D":
        cur_dt = df.index[idx]
        target_dt = cur_dt + pd.Timedelta(days=7)
        pos = int(df.index.searchsorted(target_dt))
        if pos < n:
            nxt_idx = pos
        elif (df.index[-1] - cur_dt).days >= 5 and (n - 1 - idx) >= 3:
            nxt_idx = n - 1
        else:
            return None, None, None
    else:
        nxt_idx = idx + 1

    nxt_close = float(df["Close"].iloc[nxt_idx])
    nxt_date = df.index[nxt_idx].strftime("%Y-%m-%d")
    ret_pct = round(((nxt_close - cur_close) / cur_close) * 100.0, 2)
    return ret_pct, nxt_close, nxt_date


def _judge_direction(score: float, next_ret: Optional[float]) -> Optional[str]:
    """Check whether realized next-week direction matched the technical signal bucket."""
    if next_ret is None:
        return None
    if score >= BULL_ACCURACY_CUTOFF:
        return "hit" if next_ret > 0 else "miss"
    if score < BEAR_ACCURACY_CUTOFF:
        return "hit" if next_ret < 0 else "miss"
    return "neutral"


def _forward_stats_for_indices(
    closes: np.ndarray,
    lows: np.ndarray,
    indices: List[int],
    h_short: int,
    h_mid: int,
    h_long: int,
) -> dict:
    """Compute win rates, average returns, and 20-bar MDD from bar indices without look-ahead."""
    n = len(closes)

    def _calc_horizon(h: int) -> Tuple[float, float]:
        rets = []
        for idx in indices:
            if idx + h < n and closes[idx] > 0:
                rets.append((closes[idx + h] - closes[idx]) / closes[idx] * 100.0)
        if not rets:
            return 0.0, 0.0
        wins = sum(1 for r in rets if r > 0)
        return round((wins / len(rets)) * 100.0, 1), round(float(np.mean(rets)), 2)

    wr_s, ret_s = _calc_horizon(h_short)
    wr_m, ret_m = _calc_horizon(h_mid)
    wr_l, ret_l = _calc_horizon(h_long)

    mdds = []
    for idx in indices:
        end_idx = min(n, idx + h_mid + 1)
        if end_idx - idx >= 2 and closes[idx] > 0:
            min_future = float(np.min(lows[idx + 1 : end_idx]))
            dd = min(0.0, (min_future - closes[idx]) / closes[idx] * 100.0)
            mdds.append(dd)
    avg_mdd = round(float(np.mean(mdds)), 2) if mdds else 0.0

    # Sample count is evaluated against mid horizon availability
    valid_mid = sum(1 for idx in indices if idx + h_mid < n)
    return {
        "sample_count": valid_mid,
        "win_rate_5": wr_s,
        "avg_return_5": ret_s,
        "win_rate_20": wr_m,
        "avg_return_20": ret_m,
        "win_rate_60": wr_l,
        "avg_return_60": ret_l,
        "avg_mdd_20": avg_mdd,
    }


def compute_score_history_and_backtest(
    df: pd.DataFrame,
    timeframe: Timeframe,
    style: TradingStyle = "overall",
    market_df: Optional[pd.DataFrame] = None,
    custom_technique_ids: Optional[List[str]] = None,
    max_eval_points: int = 90,
) -> dict:
    """Slide chronologically across df (using only data up to t) to build score history & backtest."""
    n = len(df)
    min_warmup = 35 if n >= 60 else max(12, n // 3)
    if n <= min_warmup + 2:
        raise ValueError("과거 검증을 위한 봉 데이터가 충분하지 않습니다.")

    # Combine long-term 10Y sampling with dense recent 35 bars for accurate weekly checkpoints
    recent_start = max(min_warmup, n - 36)
    long_pts = list(np.linspace(min_warmup, recent_start, num=max(10, max_eval_points - 16), dtype=int))
    recent_pts = list(np.linspace(recent_start, n - 1, num=min(16, max(2, n - recent_start)), dtype=int))
    eval_indices = sorted(set(int(i) for i in (long_pts + recent_pts)))
    if eval_indices[-1] != n - 1:
        eval_indices.append(n - 1)

    custom_set = set(custom_technique_ids) if custom_technique_ids else None
    history: List[ScoreHistoryPoint] = []
    idx_scores: List[Tuple[int, float]] = []
    snap_techs: Dict[str, List[TechniqueResult]] = {}

    # Track per-technique accuracy across non-overlapping dates (~6+ days apart on D)
    tech_stats: Dict[str, dict] = {}
    latest_techs: List[TechniqueResult] = []
    last_tech_rank_dt: Optional[pd.Timestamp] = None

    for idx in eval_indices:
        df_slice = df.iloc[: idx + 1]
        dt_slice = df_slice.index[-1]
        mkt_slice = (
            market_df.iloc[: market_df.index.searchsorted(dt_slice, side="right")]
            if market_df is not None
            else None
        )
        techs, _ = _evaluate_all_techniques(df_slice, market_df=mkt_slice)
        latest_techs = techs

        if custom_set is not None:
            active = [t for t in techs if t.id in custom_set and t.status != "na" and t.score is not None]
            s_val = clamp_score(sum(t.score for t in active if t.score is not None) / len(active)) if active else 50.0
            s_overall = s_scalp = s_swing = s_long = s_val
        else:
            s_overall = compute_weighted_score(techs, "overall")
            s_scalp = compute_weighted_score(techs, "scalp")
            s_swing = compute_weighted_score(techs, "swing")
            s_long = compute_weighted_score(techs, "long")
            s_val = {"overall": s_overall, "scalp": s_scalp, "swing": s_swing, "long": s_long}[style]

        dt_str = dt_slice.strftime("%Y-%m-%d")
        nxt_ret, nxt_close, nxt_date = _next_week_realized_return(df, idx, timeframe)
        dir_match = _judge_direction(s_val, nxt_ret)

        if nxt_ret is not None and (
            timeframe != "D"
            or last_tech_rank_dt is None
            or (dt_slice - last_tech_rank_dt).days >= 6
        ):
            last_tech_rank_dt = dt_slice
            for t in techs:
                st = tech_stats.get(t.id)
                if st is None:
                    st = {
                        "bull_total": 0,
                        "bull_hit": 0,
                        "bull_rets": [],
                        "bear_total": 0,
                        "bear_hit": 0,
                        "bear_rets": [],
                        "neutral": 0,
                        "na": 0,
                    }
                    tech_stats[t.id] = st
                if t.status == "na" or t.score is None:
                    st["na"] += 1
                elif t.score >= BULL_ACCURACY_CUTOFF:
                    st["bull_total"] += 1
                    st["bull_rets"].append(nxt_ret)
                    if nxt_ret > 0:
                        st["bull_hit"] += 1
                elif t.score < BEAR_ACCURACY_CUTOFF:
                    st["bear_total"] += 1
                    st["bear_rets"].append(nxt_ret)
                    if nxt_ret < 0:
                        st["bear_hit"] += 1
                else:
                    st["neutral"] += 1
        history.append(
            ScoreHistoryPoint(
                time=dt_str,
                close=float(df_slice["Close"].iloc[-1]),
                overall_score=s_overall,
                scalp_score=s_scalp,
                swing_score=s_swing,
                long_score=s_long,
                next_week_return_pct=nxt_ret,
                next_week_close=nxt_close,
                next_week_date=nxt_date,
                direction_match=dir_match,
            )
        )
        idx_scores.append((idx, s_val))
        if (df.index[-1] - dt_slice).days <= 45:
            snap_techs[dt_str] = techs

    closes = df["Close"].to_numpy(dtype=float)
    lows = df["Low"].to_numpy(dtype=float)
    h_short, h_mid, h_long = _bar_horizons(timeframe)

    # Bucket stats (exclude final bar if no forward bars exist naturally inside _forward_stats_for_indices)
    buckets: List[BacktestBucketStats] = []
    for label, lo, hi in SCORE_BUCKETS:
        b_indices = [idx for idx, sc in idx_scores if lo <= sc < hi]
        st = _forward_stats_for_indices(closes, lows, b_indices, h_short, h_mid, h_long)
        buckets.append(
            BacktestBucketStats(
                bucket_label=label,
                min_score=lo,
                max_score=hi,
                **st,
            )
        )

    # Score trend (improving vs weakening over recent ~3-4 evaluations)
    improving_indices = []
    weakening_indices = []
    for k in range(3, len(idx_scores)):
        idx_k, sc_k = idx_scores[k]
        _, sc_prev = idx_scores[k - 3]
        if sc_k - sc_prev >= 6.0:
            improving_indices.append(idx_k)
        elif sc_k - sc_prev <= -6.0:
            weakening_indices.append(idx_k)

    imp_st = _forward_stats_for_indices(closes, lows, improving_indices, h_short, h_mid, h_long)
    wk_st = _forward_stats_for_indices(closes, lows, weakening_indices, h_short, h_mid, h_long)
    trend_stats = [
        TrendStats(
            label="강도 지수 상승 구간 (최근 +6점 이상 개선 시점)",
            sample_count=imp_st["sample_count"],
            win_rate_20=imp_st["win_rate_20"],
            avg_return_20=imp_st["avg_return_20"],
        ),
        TrendStats(
            label="강도 지수 하락 구간 (최근 -6점 이상 둔화 시점)",
            sample_count=wk_st["sample_count"],
            win_rate_20=wk_st["win_rate_20"],
            avg_return_20=wk_st["avg_return_20"],
        ),
    ]

    # Recent checkpoints with concrete indicator reasons
    def _nearest_point(days_back: int) -> Optional[ScoreHistoryPoint]:
        target_dt = df.index[-1] - pd.Timedelta(days=days_back)
        best_pt = None
        best_diff = 999999
        for pt in history:
            pt_dt = pd.Timestamp(pt.time)
            diff = abs((target_dt - pt_dt).days)
            if diff < best_diff:
                best_diff = diff
                best_pt = pt
        return best_pt if (best_pt is not None and best_diff <= max(14, days_back // 2)) else None

    def _pt_score(pt: Optional[ScoreHistoryPoint]) -> Optional[float]:
        if pt is None:
            return None
        return {"overall": pt.overall_score, "scalp": pt.scalp_score, "swing": pt.swing_score, "long": pt.long_score}[style]

    cp_specs = [
        ("1달 전", 28),
        ("3주 전", 21),
        ("2주 전", 14),
        ("1주 전", 7),
        ("현재", 0),
    ]

    w_map = STYLE_WEIGHTS.get(style, {})
    checkpoints: Dict[str, Optional[float]] = {}
    checkpoint_details: List[CheckpointDetail] = []
    prev_sc: Optional[float] = None
    prev_techs_map: Optional[Dict[str, float]] = None

    for lbl, days_b in cp_specs:
        pt = history[-1] if days_b == 0 else _nearest_point(days_b)
        sc_val = _pt_score(pt)
        checkpoints[lbl] = sc_val
        if pt is None or sc_val is None:
            checkpoint_details.append(CheckpointDetail(label=lbl, summary_easy="해당 시점 데이터 없음"))
            continue

        delta_p = round(sc_val - prev_sc, 1) if prev_sc is not None else None
        techs_at = snap_techs.get(pt.time, [])
        scored_at = [
            t for t in techs_at
            if t.status != "na" and t.score is not None and (custom_set is None or t.id in custom_set) and w_map.get(t.id, 1.0) > 0
        ]
        cur_map = {t.id: float(t.score) for t in scored_at if t.score is not None}

        reasons: List[str] = []
        if prev_techs_map is not None and scored_at:
            diffs = [
                (t, (t.score or 50.0) - prev_techs_map[t.id])
                for t in scored_at
                if t.id in prev_techs_map
            ]
            diffs.sort(key=lambda x: abs(x[1]), reverse=True)
            for t, dv in diffs[:2]:
                if abs(dv) >= 2.0:
                    reasons.append(f"{t.name}: {dv:+.0f}점 변화 ({t.score:.0f}점)")

        if not reasons and scored_at:
            top_hi = max(scored_at, key=lambda t: (t.score or 0.0) * w_map.get(t.id, 1.0))
            top_lo = min(scored_at, key=lambda t: (t.score or 100.0))
            reasons = [
                f"강세 요인: {top_hi.name} ({top_hi.score:.0f}점)",
                f"약세 요인: {top_lo.name} ({top_lo.score:.0f}점)",
            ]

        if delta_p is None:
            summary = f"{pt.time} 종가 {fmt_price(pt.close)} 기준 지수는 {sc_val:.1f}점이었어요."
        elif delta_p >= 3.0:
            summary = f"직전 대비 {delta_p:+.1f}점 개선 (종가 {fmt_price(pt.close)})"
        elif delta_p <= -3.0:
            summary = f"직전 대비 {delta_p:.1f}점 둔화 (종가 {fmt_price(pt.close)})"
        else:
            summary = f"직전과 비슷한 수준 유지 ({delta_p:+.1f}점, 종가 {fmt_price(pt.close)})"

        checkpoint_details.append(
            CheckpointDetail(
                label=lbl,
                date=pt.time,
                close=pt.close,
                score=sc_val,
                delta_from_prev=delta_p,
                next_week_return_pct=pt.next_week_return_pct,
                next_week_close=pt.next_week_close,
                next_week_date=pt.next_week_date,
                direction_match=pt.direction_match,
                summary_easy=summary,
                reasons=reasons,
            )
        )
        prev_sc = sc_val
        prev_techs_map = cur_map

    current_score = idx_scores[-1][1]
    cp_1m = checkpoints.get("1달 전")

    delta_4w = round(current_score - cp_1m, 1) if cp_1m is not None else None
    if delta_4w is not None:
        if delta_4w >= 8.0:
            trend_summary = f"한 달 전({cp_1m:.0f}점)보다 {delta_4w:+.1f}점 올라, 최근 한 달 사이 차트 지표 점수가 눈에 띄게 좋아진 흐름이에요."
        elif delta_4w <= -8.0:
            trend_summary = f"한 달 전({cp_1m:.0f}점)보다 {delta_4w:.1f}점 내려가, 최근 한 달 사이 차트 힘이 식어가고 있는 흐름이에요."
        else:
            trend_summary = f"한 달 전({cp_1m:.0f}점)과 큰 차이 없이 비슷한 수준({delta_4w:+.1f}점)에 머물러 있어요."
    else:
        trend_summary = f"현재 차트 힘 점수는 {current_score:.1f}점입니다."

    # Match current bucket insight
    cur_bucket = next((b for b in buckets if b.min_score <= current_score < b.max_score), buckets[2])
    horizon_label = "20거래일(약 1달)" if timeframe == "D" else ("8주(약 2달)" if timeframe == "W" else "3개월")
    if cur_bucket.sample_count >= 5:
        bucket_insight = (
            f"쉽게 보면, 과거에 이 종목 점수가 지금과 같은 '{cur_bucket.bucket_label}'였던 날 {cur_bucket.sample_count}번 중 "
            f"{horizon_label} 뒤에 주가가 올랐던 기록은 {cur_bucket.win_rate_20:.1f}%(평균 변화 {cur_bucket.avg_return_20:+.2f}%)였어요. (과거 통계 참고용이며 미래를 보장하지 않습니다)"
        )
    else:
        bucket_insight = (
            f"이 종목이 '{cur_bucket.bucket_label}' 구간이었던 과거 날짜가 {cur_bucket.sample_count}번뿐이라 아직 데이터가 적어요. 아래 과거 기록을 함께 참고하세요."
        )

    # Aggregate overall historical hit/miss accuracy across past score evaluations
    bullish_total = 0
    bullish_hit = 0
    bearish_total = 0
    bearish_hit = 0
    neutral_count = 0
    for pt in history:
        if pt.direction_match is None or pt.next_week_return_pct is None:
            continue
        sc = _pt_score(pt)
        if sc is None:
            continue
        if sc >= BULL_ACCURACY_CUTOFF:
            bullish_total += 1
            if pt.direction_match == "hit":
                bullish_hit += 1
        elif sc < BEAR_ACCURACY_CUTOFF:
            bearish_total += 1
            if pt.direction_match == "hit":
                bearish_hit += 1
        else:
            neutral_count += 1

    total_judged = bullish_total + bearish_total
    hit_count = bullish_hit + bearish_hit
    miss_count = total_judged - hit_count
    hit_rate = round((hit_count / total_judged) * 100.0, 1) if total_judged > 0 else 0.0
    bull_rate = round((bullish_hit / bullish_total) * 100.0, 1) if bullish_total > 0 else 0.0
    bear_rate = round((bearish_hit / bearish_total) * 100.0, 1) if bearish_total > 0 else 0.0

    if total_judged < 5:
        verdict = "방향 신호 표본 부족 (중립 구간 위주)"
    elif hit_rate >= 65.0:
        verdict = "과거 방향 일치율 높음 (통계 참고용)"
    elif hit_rate >= 55.0:
        verdict = "과거 방향 일치율 양호 (평균 이상)"
    elif hit_rate >= 48.0:
        verdict = "보통 수준 (상·하방 혼조)"
    else:
        verdict = "과거 사후 변동 엇갈림 잦음 (변동성 주의)"

    next_lbl = "다음 달" if timeframe == "M" else "그 다음 주"
    accuracy_summary = DirectionAccuracySummary(
        total_judged=total_judged,
        hit_count=hit_count,
        miss_count=miss_count,
        neutral_count=neutral_count,
        hit_rate=hit_rate,
        bullish_total=bullish_total,
        bullish_hit=bullish_hit,
        bullish_rate=bull_rate,
        bearish_total=bearish_total,
        bearish_hit=bearish_hit,
        bearish_rate=bear_rate,
        bull_cutoff=BULL_ACCURACY_CUTOFF,
        bear_cutoff=BEAR_ACCURACY_CUTOFF,
        verdict_label=verdict,
        rule_text=(
            f"60점 이상(오름 쪽 우세)일 때 {next_lbl} 실제로 오르면 일치(⭕) / "
            f"45점 미만(내림 쪽 우세)일 때 {next_lbl} 실제로 내리면 일치(⭕) · "
            f"45~59점 중립 구간은 제외"
        ),
    )

    # Build 1~50 ranking for each of the 50 individual techniques on this stock
    raw_ranks: List[TechniqueAccuracyRank] = []
    for t in latest_techs:
        st = tech_stats.get(t.id, {})
        b_tot = int(st.get("bull_total", 0))
        b_hit = int(st.get("bull_hit", 0))
        b_rets = st.get("bull_rets", [])
        s_tot = int(st.get("bear_total", 0))
        s_hit = int(st.get("bear_hit", 0))
        s_rets = st.get("bear_rets", [])
        n_cnt = int(st.get("neutral", 0))
        na_cnt = int(st.get("na", 0))

        t_judged = b_tot + s_tot
        t_hit = b_hit + s_hit
        t_miss = t_judged - t_hit
        t_rate = round((t_hit / t_judged) * 100.0, 1) if t_judged > 0 else 0.0
        # Bayesian smoothed score (50% baseline with weight=6) avoids 1/1=100% beating 40/55
        rel_score = round(((t_hit + 3.0) / (t_judged + 6.0)) * 100.0, 1) if t_judged > 0 else 0.0
        avg_b_ret = round(float(np.mean(b_rets)), 2) if b_rets else None
        avg_s_ret = round(float(np.mean(s_rets)), 2) if s_rets else None

        raw_ranks.append(
            TechniqueAccuracyRank(
                rank=0,
                id=t.id,
                name=t.name,
                category=t.category,
                category_key=t.category_key,
                total_judged=t_judged,
                hit_count=t_hit,
                miss_count=t_miss,
                neutral_count=n_cnt,
                na_count=na_cnt,
                hit_rate=t_rate,
                reliability_score=rel_score,
                bullish_total=b_tot,
                bullish_hit=b_hit,
                avg_bull_return=avg_b_ret,
                bearish_total=s_tot,
                bearish_hit=s_hit,
                avg_bear_return=avg_s_ret,
                current_score=t.score,
                current_status=t.status,
                current_signal_label=t.signal_label,
            )
        )

    raw_ranks.sort(
        key=lambda r: (
            1 if r.total_judged > 0 else 0,
            r.reliability_score,
            r.hit_rate,
            r.hit_count,
        ),
        reverse=True,
    )
    technique_rankings = [
        r.model_copy(update={"rank": i + 1}) for i, r in enumerate(raw_ranks)
    ]

    return {
        "current_score": current_score,
        "score_trend_summary": trend_summary,
        "score_delta_4w": delta_4w,
        "recent_checkpoints": checkpoints,
        "checkpoint_details": checkpoint_details,
        "score_history": history,
        "stock_buckets": buckets,
        "stock_trend_stats": trend_stats,
        "current_bucket_insight": bucket_insight,
        "accuracy_summary": accuracy_summary,
        "technique_rankings": technique_rankings,
        "idx_scores": idx_scores,
    }
