from dataclasses import dataclass
from typing import List, Tuple
import numpy as np
import pandas as pd


@dataclass
class PivotPoint:
    index: int
    date: str
    price: float
    kind: str  # "H" or "L"


def detect_zigzag_pivots(
    df: pd.DataFrame, pct_threshold: float = 0.04
) -> List[PivotPoint]:
    """Detect alternating swing high/low pivots using a percentage ZigZag filter."""
    if len(df) < 5:
        return []

    highs = df["High"].to_numpy(dtype=float)
    lows = df["Low"].to_numpy(dtype=float)
    dates = [idx.strftime("%Y-%m-%d") for idx in df.index]

    pivots: List[PivotPoint] = []
    trend = 0  # 1 = searching for high, -1 = searching for low
    ext_idx = 0
    ext_high = highs[0]
    ext_low = lows[0]

    for i in range(1, len(df)):
        if trend == 0:
            if highs[i] >= ext_low * (1.0 + pct_threshold):
                pivots.append(PivotPoint(ext_idx, dates[ext_idx], float(ext_low), "L"))
                trend = 1
                ext_idx = i
                ext_high = highs[i]
            elif lows[i] <= ext_high * (1.0 - pct_threshold):
                pivots.append(PivotPoint(ext_idx, dates[ext_idx], float(ext_high), "H"))
                trend = -1
                ext_idx = i
                ext_low = lows[i]
            else:
                if highs[i] > ext_high:
                    ext_high = highs[i]
                    ext_idx = i
                if lows[i] < ext_low:
                    ext_low = lows[i]
                    ext_idx = i
        elif trend == 1:
            if highs[i] > ext_high:
                ext_high = highs[i]
                ext_idx = i
            elif lows[i] <= ext_high * (1.0 - pct_threshold):
                pivots.append(PivotPoint(ext_idx, dates[ext_idx], float(ext_high), "H"))
                trend = -1
                ext_idx = i
                ext_low = lows[i]
        else:  # trend == -1
            if lows[i] < ext_low:
                ext_low = lows[i]
                ext_idx = i
            elif highs[i] >= ext_low * (1.0 + pct_threshold):
                pivots.append(PivotPoint(ext_idx, dates[ext_idx], float(ext_low), "L"))
                trend = 1
                ext_idx = i
                ext_high = highs[i]

    # Append final pending extreme if distinct from last pivot
    if trend == 1 and (not pivots or pivots[-1].index != ext_idx):
        pivots.append(PivotPoint(ext_idx, dates[ext_idx], float(ext_high), "H"))
    elif trend == -1 and (not pivots or pivots[-1].index != ext_idx):
        pivots.append(PivotPoint(ext_idx, dates[ext_idx], float(ext_low), "L"))

    return pivots


def cluster_price_levels(
    levels: List[float], tolerance_pct: float = 0.025
) -> List[Tuple[float, int]]:
    """Cluster nearby pivot prices into (mean_level, touch_count) sorted by touches."""
    if not levels:
        return []
    sorted_vals = sorted(levels)
    clusters: List[List[float]] = [[sorted_vals[0]]]
    for val in sorted_vals[1:]:
        ref = float(np.mean(clusters[-1]))
        if abs(val - ref) / max(1e-6, ref) <= tolerance_pct:
            clusters[-1].append(val)
        else:
            clusters.append([val])

    out = [(float(np.mean(c)), len(c)) for c in clusters]
    out.sort(key=lambda x: (-x[1], x[0]))
    return out


def compute_volume_profile(
    df: pd.DataFrame, bins: int = 24
) -> dict[str, float]:
    """Approximate price-volume distribution (VPVR) over df to find POC and Value Area."""
    if len(df) < 5:
        c_now = float(df["Close"].iloc[-1])
        return {"poc": c_now, "vah": c_now, "val": c_now, "poc_volume_share": 0.0}

    low_min = float(df["Low"].min())
    high_max = float(df["High"].max())
    if high_max <= low_min:
        return {"poc": low_min, "vah": high_max, "val": low_min, "poc_volume_share": 1.0}

    edges = np.linspace(low_min, high_max, bins + 1)
    centers = (edges[:-1] + edges[1:]) / 2.0
    vol_bins = np.zeros(bins, dtype=float)

    tp = ((df["High"] + df["Low"] + df["Close"]) / 3.0).to_numpy(dtype=float)
    vols = df["Volume"].to_numpy(dtype=float)
    indices = np.clip(np.digitize(tp, edges) - 1, 0, bins - 1)
    for b_idx, v in zip(indices, vols):
        vol_bins[b_idx] += v

    total_vol = float(vol_bins.sum())
    if total_vol <= 0:
        mid = (low_min + high_max) / 2.0
        return {"poc": mid, "vah": high_max, "val": low_min, "poc_volume_share": 0.0}

    poc_idx = int(np.argmax(vol_bins))
    poc_price = float(centers[poc_idx])
    poc_share = float(vol_bins[poc_idx] / total_vol)

    # Expand outward from POC until reaching 70% Value Area
    lo_idx = poc_idx
    hi_idx = poc_idx
    acc_vol = vol_bins[poc_idx]
    target_vol = total_vol * 0.70

    while acc_vol < target_vol and (lo_idx > 0 or hi_idx < bins - 1):
        left_v = vol_bins[lo_idx - 1] if lo_idx > 0 else -1.0
        right_v = vol_bins[hi_idx + 1] if hi_idx < bins - 1 else -1.0
        if left_v >= right_v and lo_idx > 0:
            lo_idx -= 1
            acc_vol += vol_bins[lo_idx]
        elif hi_idx < bins - 1:
            hi_idx += 1
            acc_vol += vol_bins[hi_idx]
        else:
            break

    return {
        "poc": round(poc_price, 1),
        "vah": round(float(edges[hi_idx + 1]), 1),
        "val": round(float(edges[lo_idx]), 1),
        "poc_volume_share": round(poc_share * 100.0, 1),
    }
