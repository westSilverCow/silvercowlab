from typing import List
import numpy as np
import pandas as pd

from app.analysis.helpers import classify_score, fmt_pct, fmt_price
from app.analysis.indicators import (
    cci,
    clamp_score,
    macd,
    roc,
    rsi,
    stochastic,
    williams_r,
)
from app.models.schemas import TechniqueResult

CATEGORY_KEY = "momentum"
CATEGORY_NAME = "6. 모멘텀·오실레이터 지표"


def evaluate_momentum_techniques(df: pd.DataFrame) -> List[TechniqueResult]:
    """Evaluate all 6 momentum and oscillator indicators."""
    close = df["Close"]
    c_now = float(close.iloc[-1])
    results: List[TechniqueResult] = []

    # 9. RSI (14)
    rsi_s = rsi(close, 14)
    r_now = float(rsi_s.iloc[-1])
    r_prev = float(rsi_s.iloc[-2]) if len(rsi_s) >= 2 else r_now
    # Sweet spot: rising from oversold or steady bullish 50~68; >75 gets slight overheat trim
    if r_now < 30:
        s9 = 58.0 + (r_now - r_prev) * 1.5  # oversold bounce potential
        rsi_zone = "과매도 구간(이격 과대)"
    elif r_now < 45:
        s9 = 40.0 + (r_now - 30) * 1.0 + (5.0 if r_now > r_prev else -5.0)
        rsi_zone = "약세·회복 초입"
    elif r_now <= 68:
        s9 = 60.0 + (r_now - 45) * 1.1 + (4.0 if r_now > r_prev else -3.0)
        rsi_zone = "상방 탄력 우위"
    elif r_now <= 75:
        s9 = 78.0
        rsi_zone = "강한 상방 탄력(과열 근접)"
    else:
        s9 = 64.0 - (r_now - 75) * 1.2
        rsi_zone = "과매수 과열(이격 확대)"
    s9 = clamp_score(s9)
    st9, lbl9 = classify_score(s9)
    results.append(
        TechniqueResult(
            id="mom_rsi",
            name="RSI (상대강도지수)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s9,
            status=st9,
            signal_label=lbl9,
            summary_easy=(
                f"RSI는 단기 상승 탄력이 얼마나 달아올랐는지 0~100으로 보여주는 체온계예요. "
                f"현재 {r_now:.1f}로 '{rsi_zone}' 상태입니다."
            ),
            up_condition=(
                f"주가가 {fmt_price(c_now * 1.025)}(+2.5%) 이상 올라 RSI가 55~65의 탄탄한 상승 구간에 안착하면 점수가 올라가요."
                if r_now < 65
                else f"단기 과열(70 이상)이 진정되면서 60선 지지를 받으면 다시 건강한 점수를 회복해요."
            ),
            down_condition=(
                f"주가가 -3% 이상 밀려 RSI가 40 아래로 꺾이면 상방 탄력이 식으며 30점대 이하로 낮아져요."
            ),
            metrics={"rsi14": round(r_now, 1), "zone": rsi_zone},
        )
    )

    # 10. Stochastic (14, 3, 3)
    k_s, d_s = stochastic(df)
    k_now = float(k_s.iloc[-1])
    d_now = float(d_s.iloc[-1])
    s10 = 50.0
    if k_now > d_now:
        s10 += 18.0
    else:
        s10 -= 16.0
    if 25 <= k_now <= 75:
        s10 += 12.0 if k_now > d_now else -6.0
    elif k_now < 25:
        s10 += 8.0 if k_now > d_now else -14.0
    else:
        s10 -= 8.0  # >75 overbought caution
    s10 = clamp_score(s10)
    st10, lbl10 = classify_score(s10)
    results.append(
        TechniqueResult(
            id="mom_stochastic",
            name="스토캐스틱 오실레이터",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s10,
            status=st10,
            signal_label=lbl10,
            summary_easy=(
                f"최근 14일 동안 가장 싸던 날과 비싸던 날 사이에서 오늘 가격이 어느 높이인지 보여줘요. "
                f"%K({k_now:.1f})가 기준선 %D({d_now:.1f}) {'위에서 상승' if k_now > d_now else '아래에서 주춤'} 중입니다."
            ),
            up_condition=(
                f"%K선이 %D선을 상향 돌파(골든크로스)하고 50 위로 올라서면 75점 이상 강세 신호가 나와요."
            ),
            down_condition=(
                f"%K선이 %D선 아래로 꺾이거나 80 과열권에서 하락 반전하면 점수가 빠르게 낮아져요."
            ),
            metrics={"k": round(k_now, 1), "d": round(d_now, 1)},
        )
    )

    # 11. CCI (20)
    cci_s = cci(df, 20)
    cci_now = float(cci_s.iloc[-1])
    cci_prev = float(cci_s.iloc[-2]) if len(cci_s) >= 2 else cci_now
    if cci_now >= 100:
        s11 = 78.0 + min(12.0, (cci_now - 100) * 0.08)
    elif cci_now >= 0:
        s11 = 56.0 + (cci_now / 100.0) * 18.0
    elif cci_now >= -100:
        s11 = 38.0 + ((cci_now + 100) / 100.0) * 16.0
    else:
        s11 = 22.0 + (8.0 if cci_now > cci_prev else -5.0)
    s11 = clamp_score(s11)
    st11, lbl11 = classify_score(s11)
    results.append(
        TechniqueResult(
            id="mom_cci",
            name="CCI (평균 가격 이탈도)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s11,
            status=st11,
            signal_label=lbl11,
            summary_easy=(
                f"CCI는 주가가 평소 평균에서 얼마나 힘차게 벗어났는지 재요(+100 이상이면 강한 상승). "
                f"현재 {cci_now:.1f}입니다."
            ),
            up_condition="주가가 강세를 이어 CCI가 +100을 돌파하면 추세 가속으로 80점대에 진입해요.",
            down_condition="CCI가 0선 아래를 지나 -100 밑으로 떨어지면 약세 추세 진입으로 20점대로 내려가요.",
            metrics={"cci20": round(cci_now, 1)},
        )
    )

    # 12. Williams %R
    wr_s = williams_r(df, 14)
    wr_now = float(wr_s.iloc[-1])
    wr_prev = float(wr_s.iloc[-2]) if len(wr_s) >= 2 else wr_now
    if -50 <= wr_now <= -20:
        s12 = 74.0
    elif wr_now > -20:
        s12 = 66.0  # strong momentum but near top
    elif wr_now >= -80:
        s12 = 44.0 + (6.0 if wr_now > wr_prev else -6.0)
    else:
        s12 = 34.0 + (12.0 if wr_now > wr_prev else -10.0)
    s12 = clamp_score(s12)
    st12, lbl12 = classify_score(s12)
    results.append(
        TechniqueResult(
            id="mom_williams_r",
            name="윌리엄스 %R (단기 과열·침체)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s12,
            status=st12,
            signal_label=lbl12,
            summary_easy=(
                f"최근 14봉 최고가 대비 얼마나 높은지 0~-100으로 빠르게 반응하는 지표예요(-20 이상 과매수, -80 이하 과매도). "
                f"현재 {wr_now:.1f}입니다."
            ),
            up_condition="최근 14봉 고점 부근(-35 ~ -20)으로 빠르게 치고 올라오면 점수가 높아져요.",
            down_condition="-80 아래 침체권에 머물며 반등하지 못하면 20~30점대 약세가 이어져요.",
            metrics={"williams_r": round(wr_now, 1)},
        )
    )

    # 13. ROC (12)
    roc_s = roc(close, 12)
    roc_now = float(roc_s.iloc[-1])
    roc_prev = float(roc_s.iloc[-2]) if len(roc_s) >= 2 else roc_now
    s13 = clamp_score(50.0 + roc_now * 2.2 + (6.0 if roc_now > roc_prev else -6.0))
    st13, lbl13 = classify_score(s13)
    results.append(
        TechniqueResult(
            id="mom_roc",
            name="ROC (가격 변화 속도)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s13,
            status=st13,
            signal_label=lbl13,
            summary_easy=(
                f"12봉 전과 비교해 주가가 몇 % 변했는지 보여주는 '속도계'예요. "
                f"현재 {fmt_pct(roc_now)} 변화율을 기록 중입니다."
            ),
            up_condition="12봉 전 대비 상승률(ROC)이 0% 위로 커지고 속도가 붙으면 점수가 올라가요.",
            down_condition="ROC가 0% 아래 마이너스로 떨어지고 낙폭이 커지면 점수가 낮아져요.",
            metrics={"roc12_pct": round(roc_now, 2)},
        )
    )

    # 14. Divergence (Price vs RSI & MACD Histogram)
    div_type = "none"
    s14 = 52.0
    if len(df) >= 30:
        _, _, hist = macd(close)
        win_recent = slice(-10, None)
        win_prev = slice(-30, -10)
        p_low_rec = float(close.iloc[win_recent].min())
        p_low_prev = float(close.iloc[win_prev].min())
        r_low_rec = float(rsi_s.iloc[win_recent].min())
        r_low_prev = float(rsi_s.iloc[win_prev].min())

        p_high_rec = float(close.iloc[win_recent].max())
        p_high_prev = float(close.iloc[win_prev].max())
        r_high_rec = float(rsi_s.iloc[win_recent].max())
        r_high_prev = float(rsi_s.iloc[win_prev].max())
        h_high_rec = float(hist.iloc[win_recent].max())
        h_high_prev = float(hist.iloc[win_prev].max())

        # Bullish divergence: lower price low, higher RSI low
        if p_low_rec < p_low_prev * 0.995 and r_low_rec > r_low_prev + 2.0:
            div_type = "bullish"
            s14 = 84.0
        # Bearish divergence: higher price high, lower RSI & MACD hist high
        elif p_high_rec > p_high_prev * 1.005 and r_high_rec < r_high_prev - 2.0 and h_high_rec < h_high_prev:
            div_type = "bearish"
            s14 = 24.0
        elif r_now > float(rsi_s.iloc[-10]) and c_now >= float(close.iloc[-10]):
            s14 = 62.0

    st14, lbl14 = classify_score(s14)
    div_desc = {
        "bullish": "주가는 전저점보다 내려갔지만 RSI 힘은 오히려 높아진 '강세 다이버전스(반등 예고)'가 포착되었어요!",
        "bearish": "주가는 전고점을 넘었지만 RSI·MACD 힘은 약해진 '약세 다이버전스(피로 누적)'가 감지되었어요.",
        "none": "주가와 모멘텀 지표가 큰 엇박자 없이 같은 방향으로 움직이고 있어요(특이 다이버전스 없음).",
    }[div_type]
    results.append(
        TechniqueResult(
            id="mom_divergence",
            name="다이버전스 분석 (괴리 포착)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s14,
            status=st14,
            signal_label=lbl14,
            summary_easy=div_desc,
            up_condition=(
                f"주가가 눌리더라도 RSI 저점이 이전 저점보다 높게 유지된 채 반등하면 강세 다이버전스(80점+)로 작동해요."
            ),
            down_condition=(
                f"주가는 오르는데 RSI/MACD 고점이 계속 낮아지면 상승 힘이 빠지는 약세 다이버전스(20점대)가 발생해요."
            ),
            metrics={"divergence_type": div_type},
        )
    )

    return results
