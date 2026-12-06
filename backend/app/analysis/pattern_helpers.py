from typing import Tuple
import numpy as np

from app.analysis.helpers import classify_score
from app.analysis.indicators import clamp_score
from app.models.schemas import TechniqueResult


def na_pattern(
    tid: str,
    name: str,
    category: str,
    category_key: str,
    easy_desc: str,
    up_cond: str,
    down_cond: str,
) -> TechniqueResult:
    return TechniqueResult(
        id=tid,
        name=name,
        category=category,
        category_key=category_key,
        score=None,
        status="na",
        signal_label="미감지 (해당 없음)",
        summary_easy=easy_desc,
        up_condition=up_cond,
        down_condition=down_cond,
        metrics={"detected": False},
    )


def active_pattern(
    tid: str,
    name: str,
    category: str,
    category_key: str,
    score: float,
    summary_easy: str,
    up_condition: str,
    down_condition: str,
    metrics: dict,
    state_note: str = "",
) -> TechniqueResult:
    sc = clamp_score(score)
    st, lbl = classify_score(sc)
    if state_note:
        lbl = f"{lbl} · {state_note}"
    return TechniqueResult(
        id=tid,
        name=name,
        category=category,
        category_key=category_key,
        score=sc,
        status=st,
        signal_label=lbl,
        summary_easy=summary_easy,
        up_condition=up_condition,
        down_condition=down_condition,
        metrics={"detected": True, **metrics},
    )


def fit_line_pct(xs: np.ndarray, ys: np.ndarray, ref_price: float) -> Tuple[float, float]:
    """Return (slope_pct_per_bar, value_at_last_x) for linear fit."""
    if len(xs) < 2 or ref_price <= 0:
        return 0.0, float(ys[-1]) if len(ys) else ref_price
    slope, intercept = np.polyfit(xs, ys, 1)
    val_end = float(slope * xs[-1] + intercept)
    slope_pct = (float(slope) / ref_price) * 100.0
    return slope_pct, val_end
