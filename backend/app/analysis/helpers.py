import math
from typing import Tuple
from app.models.schemas import TechniqueStatus


def fmt_price(price: float) -> str:
    """Format KRW price neatly with commas."""
    if price is None or math.isnan(price) or math.isinf(price):
        return "-원"
    return f"{int(round(price)):,}원"


def fmt_pct(pct: float) -> str:
    sign = "+" if pct > 0 else ""
    return f"{sign}{pct:.1f}%"


def classify_score(score: float) -> Tuple[TechniqueStatus, str]:
    """Map 0~100 score to status and beginner-friendly Korean signal label."""
    if score >= 75:
        return "bullish", "강세 우위 (튼튼)"
    if score >= 60:
        return "bullish", "양호 (오름 쪽 우세)"
    if score >= 45:
        return "neutral", "중립 (오르내림 팽팽)"
    if score >= 30:
        return "bearish", "약세 주의 (밀리는 중)"
    return "bearish", "약세 구간 (내림 힘 우세)"


def pct_diff(current: float, target: float) -> float:
    if current == 0:
        return 0.0
    return ((target - current) / current) * 100.0
