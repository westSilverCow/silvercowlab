from typing import List, Optional
import numpy as np
import pandas as pd

from app.analysis.helpers import classify_score, fmt_pct, fmt_price, pct_diff
from app.analysis.indicators import (
    atr,
    bollinger_bands,
    clamp_score,
    ema,
    keltner_channels,
    mfi,
    obv,
    rolling_vwap,
    sma,
)
from app.models.schemas import TechniqueResult

CATEGORY_KEY = "volatility_volume"
CATEGORY_NAME = "7. 변동성·거래량·시장 폭 지표"


def evaluate_volatility_volume_techniques(
    df: pd.DataFrame,
    market_df: Optional[pd.DataFrame] = None,
) -> List[TechniqueResult]:
    """Evaluate all 7 volatility, volume, and market-breadth indicators."""
    close = df["Close"]
    c_now = float(close.iloc[-1])
    vol = df["Volume"]
    v_now = float(vol.iloc[-1])
    v_avg20 = float(vol.rolling(20, min_periods=1).mean().iloc[-1])
    results: List[TechniqueResult] = []

    # 15. Bollinger Bands (20, 2)
    bb_u, bb_m, bb_l = bollinger_bands(close, 20, 2.0)
    u_now = float(bb_u.iloc[-1])
    m_now = float(bb_m.iloc[-1])
    l_now = float(bb_l.iloc[-1])
    bw = (u_now - l_now) / max(1.0, m_now)
    bw_series = ((bb_u - bb_l) / bb_m.replace(0.0, np.nan)).fillna(0.1)
    bw_pct_rank = float((bw_series.tail(60) <= bw).mean() * 100.0)
    pos_b = (c_now - l_now) / max(1e-6, u_now - l_now)  # 0=lower, 0.5=mid, 1=upper

    if pos_b >= 0.95:
        s15 = 78.0 if bw_pct_rank < 40 else 66.0  # breakout vs extended
    elif pos_b >= 0.5:
        s15 = 62.0 + (pos_b - 0.5) * 32.0
    elif pos_b >= 0.15:
        s15 = 42.0 + (pos_b - 0.15) * 45.0
    else:
        s15 = 48.0  # touching lower band (possible bounce watch)
    s15 = clamp_score(s15)
    st15, lbl15 = classify_score(s15)
    squeeze_msg = "밴드 폭이 좁아진 '스퀴즈(에너지 응축)' 상태라 조만간 큰 방향이 나올 수 있어요." if bw_pct_rank <= 25 else f"현재 밴드 위치는 {pos_b*100:.0f}% 지점입니다."
    results.append(
        TechniqueResult(
            id="vol_bollinger",
            name="볼린저 밴드 (변동성 도로)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s15,
            status=st15,
            signal_label=lbl15,
            summary_easy=(
                f"볼린저 밴드는 주가가 다니는 '차선'이에요. 중심선({fmt_price(m_now)})을 기준으로 "
                f"{'윗길(상단 쪽)을 달리는 긍정적 흐름' if pos_b >= 0.5 else '아랫길(하단 쪽)에 머무는 상태'}이며, {squeeze_msg}"
            ),
            up_condition=(
                f"중심선 {fmt_price(m_now)} 위를 유지하고 상단 {fmt_price(u_now)}({fmt_pct(pct_diff(c_now, u_now))}) 부근으로 힘 있게 올라서면 강세 점수가 커져요."
            ),
            down_condition=(
                f"중심선 {fmt_price(m_now)}과 하단선 {fmt_price(l_now)}({fmt_pct(pct_diff(c_now, l_now))}) 아래로 밀리면 약세 밴드 타기로 감점돼요."
            ),
            metrics={
                "upper": round(u_now, 1),
                "middle": round(m_now, 1),
                "lower": round(l_now, 1),
                "percent_b": round(pos_b, 2),
                "bandwidth_pct_rank": round(bw_pct_rank, 1),
            },
        )
    )

    # 16. ATR (14) — Stability & Volatility Risk Score
    atr_s = atr(df, 14)
    atr_now = float(atr_s.iloc[-1])
    atr_pct = (atr_now / max(1.0, c_now)) * 100.0
    atr_prev20 = float(atr_s.rolling(20, min_periods=1).mean().iloc[-1])
    # Moderate volatility (1.5%~3.5%) scores steady; extreme spikes (>6%) reduce stability score
    if atr_pct <= 2.5:
        s16 = 70.0
    elif atr_pct <= 4.0:
        s16 = 60.0
    elif atr_pct <= 6.0:
        s16 = 46.0
    else:
        s16 = 30.0
    if c_now > float(close.iloc[-2]) if len(close) >= 2 else False:
        s16 += 6.0
    s16 = clamp_score(s16)
    st16, lbl16 = classify_score(s16)
    results.append(
        TechniqueResult(
            id="vol_atr",
            name="ATR (일평균 변동폭·안정성)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s16,
            status=st16,
            signal_label=lbl16,
            summary_easy=(
                f"ATR은 하루에 주가가 평균 몇 원(몇 %)씩 출렁이는지 재는 '흔들림 지수'예요. "
                f"현재 봉 1개당 평균 {fmt_price(atr_now)}(약 {atr_pct:.1f}%) 움직이고 있어요."
            ),
            up_condition="급락 없는 안정적 변동폭(1~3%대)을 유지하면서 주가가 서서히 우상향하면 안정 점수가 높아져요.",
            down_condition="변동폭(ATR%)이 평소보다 급격히 커지며 흔들림이 심해지면 변동성 리스크 부담으로 점수가 낮아져요.",
            metrics={
                "atr14": round(atr_now, 1),
                "atr_pct": round(atr_pct, 2),
                "atr_ratio_vs_20": round(atr_now / max(1e-6, atr_prev20), 2),
            },
        )
    )

    # 17. Keltner Channels & TTM Squeeze
    kc_u, kc_m, kc_l = keltner_channels(df, 20, 20, 1.5)
    kc_u_now = float(kc_u.iloc[-1])
    kc_m_now = float(kc_m.iloc[-1])
    kc_l_now = float(kc_l.iloc[-1])
    in_ttm_squeeze = (u_now < kc_u_now) and (l_now > kc_l_now)
    if c_now > kc_u_now:
        s17 = 80.0
    elif c_now > kc_m_now:
        s17 = 68.0 if in_ttm_squeeze else 64.0
    elif c_now >= kc_l_now:
        s17 = 45.0
    else:
        s17 = 28.0
    s17 = clamp_score(s17)
    st17, lbl17 = classify_score(s17)
    results.append(
        TechniqueResult(
            id="vol_keltner",
            name="켈트너 채널 (TTM 스퀴즈)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s17,
            status=st17,
            signal_label=lbl17,
            summary_easy=(
                f"켈트너 채널은 ATR 변동성으로 만든 통로예요. "
                + (
                    "현재 주가 움직임 폭이 평소보다 크게 좁아진 '스퀴즈(모아가는 상태)' 구간이에요. 과거 차트에서는 이렇게 폭이 줄어든 뒤 위나 아래로 움직임이 커지는 경우가 종종 관찰됩니다."
                    if in_ttm_squeeze
                    else f"주가가 채널 중심({fmt_price(kc_m_now)}) {'위에서 순항' if c_now >= kc_m_now else '아래에서 눌림'} 중입니다."
                )
            ),
            up_condition=(
                f"스퀴즈 압축 후 채널 상단 {fmt_price(kc_u_now)}({fmt_pct(pct_diff(c_now, kc_u_now))})을 돌파하면 강한 추세 점수를 받아요."
            ),
            down_condition=(
                f"채널 하단 {fmt_price(kc_l_now)}({fmt_pct(pct_diff(c_now, kc_l_now))}) 아래로 이탈하면 하락 변동성 확장으로 감점돼요."
            ),
            metrics={
                "kc_upper": round(kc_u_now, 1),
                "kc_mid": round(kc_m_now, 1),
                "kc_lower": round(kc_l_now, 1),
                "ttm_squeeze": in_ttm_squeeze,
            },
        )
    )

    # 18. OBV (On-Balance Volume)
    obv_s = obv(df)
    obv_ma20 = sma(obv_s, 20)
    obv_now = float(obv_s.iloc[-1])
    obv_ma_now = float(obv_ma20.iloc[-1])
    obv_slope = float(obv_s.iloc[-1] - obv_s.iloc[-min(10, len(obv_s))])
    s18 = 50.0
    s18 += 20.0 if obv_now > obv_ma_now else -18.0
    s18 += 14.0 if obv_slope > 0 else -12.0
    if v_avg20 > 0 and v_now > v_avg20 * 1.3 and c_now >= float(df["Open"].iloc[-1]):
        s18 += 8.0
    s18 = clamp_score(s18)
    st18, lbl18 = classify_score(s18)
    results.append(
        TechniqueResult(
            id="vol_obv",
            name="OBV (거래량 누적 매집선)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s18,
            status=st18,
            signal_label=lbl18,
            summary_easy=(
                f"오른 날 거래량은 더하고 내린 날 거래량은 빼서 세력이 모으는지(매집) 파는지(이탈)를 봐요. "
                f"현재 OBV가 최근 평균선 {'위에 있어 매집 흐름' if obv_now > obv_ma_now else '아래에 있어 수급 유출 흐름'}입니다."
            ),
            up_condition=(
                f"평균 거래량({int(v_avg20):,}주)의 1.3배 이상 실린 양봉이 나오며 OBV가 평균선 위로 올라서면 점수가 크게 올라요."
            ),
            down_condition=(
                f"거래량이 실린 하락(음봉)이 연속으로 나와 OBV가 평균선 아래로 꺾이면 수급 이탈로 감점돼요."
            ),
            metrics={"obv_above_ma20": obv_now > obv_ma_now, "vol_ratio": round(v_now / max(1.0, v_avg20), 2)},
        )
    )

    # 19. Rolling VWAP (20-bar)
    vwap_s = rolling_vwap(df, 20)
    vwap_now = float(vwap_s.iloc[-1])
    vwap_diff = pct_diff(vwap_now, c_now)
    s19 = clamp_score(52.0 + vwap_diff * 4.0)
    st19, lbl19 = classify_score(s19)
    results.append(
        TechniqueResult(
            id="vol_vwap",
            name="롤링 VWAP (거래량 가중 평균가)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s19,
            status=st19,
            signal_label=lbl19,
            summary_easy=(
                f"최근 20개 봉 동안 거래량 가중치로 계산한 '시장 평균 체결 단가'예요(약 {fmt_price(vwap_now)}). "
                f"현재 주가가 이 평균단가보다 {fmt_pct(vwap_diff)} {'위에 있어 상방 우위 흐름' if vwap_diff >= 0 else '아래에 있어 본전 매물 벽 부담이 있는 편'}이에요."
            ),
            up_condition=(
                f"주가가 거래량 평균단가 {fmt_price(vwap_now)}({fmt_pct(pct_diff(c_now, vwap_now))}) 위로 올라 안착하면 점수가 올라가요."
            ),
            down_condition=(
                f"{fmt_price(vwap_now)} 아래로 내려가면 평균 체결단가 하회로 매물 저항이 생겨 감점돼요."
            ),
            metrics={"vwap20": round(vwap_now, 1), "diff_pct": round(vwap_diff, 2)},
        )
    )

    # 20. MFI (14)
    mfi_s = mfi(df, 14)
    mfi_now = float(mfi_s.iloc[-1])
    mfi_prev = float(mfi_s.iloc[-2]) if len(mfi_s) >= 2 else mfi_now
    if 48 <= mfi_now <= 78:
        s20 = 64.0 + (mfi_now - 48) * 0.7
    elif mfi_now > 78:
        s20 = 68.0 - (mfi_now - 78) * 0.8
    elif mfi_now >= 25:
        s20 = 40.0 + (mfi_now - 25) * 0.9
    else:
        s20 = 45.0 + (8.0 if mfi_now > mfi_prev else -10.0)
    s20 = clamp_score(s20)
    st20, lbl20 = classify_score(s20)
    results.append(
        TechniqueResult(
            id="vol_mfi",
            name="MFI (자금 흐름 지수)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s20,
            status=st20,
            signal_label=lbl20,
            summary_easy=(
                f"MFI는 '돈(거래량)을 반영한 RSI'로, 실제 자금이 들어오는지 나가는지 보여줘요. "
                f"현재 {mfi_now:.1f}로 {'자금 유입이 양호' if mfi_now >= 50 else '자금 유입이 다소 약함'}한 상태입니다."
            ),
            up_condition="거래량이 늘어난 상승이 이어져 MFI가 55~75 구간에 들어서면 강한 자금 유입 점수를 받아요.",
            down_condition="거래량을 동반한 하락으로 MFI가 35 아래로 떨어지면 자금 이탈로 점수가 낮아져요.",
            metrics={"mfi14": round(mfi_now, 1)},
        )
    )

    # 21. Market Breadth: ADL & McClellan Oscillator (using Market Index or Breadth Series)
    if market_df is not None and len(market_df) >= 20:
        m_close = market_df["Close"]
        m_sma20 = float(sma(m_close, 20).iloc[-1])
        m_sma60 = float(sma(m_close, 60).iloc[-1])
        m_now = float(m_close.iloc[-1])
        # If market_df provides explicit net_advances column (breadth basket), compute true ADL & McClellan
        if "NetAdvances" in market_df.columns:
            net_adv = market_df["NetAdvances"]
            adl = net_adv.cumsum()
            mcclellan = float((ema(net_adv, 19) - ema(net_adv, 39)).iloc[-1])
            adl_above = float(adl.iloc[-1]) > float(sma(adl, 20).iloc[-1])
            s21 = clamp_score(50.0 + (18.0 if adl_above else -15.0) + max(-25.0, min(25.0, mcclellan * 1.5)))
            breadth_note = f"시장 등락주선(ADL) {'우상향' if adl_above else '하락'} 및 맥클렐런 오실레이터({mcclellan:+.1f}) 반영"
            m_metrics = {"mcclellan_osc": round(mcclellan, 2), "adl_uptrend": adl_above}
        else:
            # Market index (KOSPI/KOSDAQ) trend context + relative strength
            m_roc20 = pct_diff(float(m_close.iloc[-min(20, len(m_close))]), m_now)
            s_roc20 = pct_diff(float(close.iloc[-min(20, len(close))]), c_now)
            rel_strength = s_roc20 - m_roc20
            s21 = clamp_score(
                50.0
                + (15.0 if m_now > m_sma20 else -12.0)
                + (10.0 if m_now > m_sma60 else -8.0)
                + max(-18.0, min(18.0, rel_strength * 1.2))
            )
            breadth_note = f"시장 지수 흐름({fmt_pct(m_roc20)}) 대비 이 종목의 상대 강도는 {fmt_pct(rel_strength)}입니다."
            m_metrics = {"market_20_pct": round(m_roc20, 2), "relative_strength_pct": round(rel_strength, 2)}
    else:
        s21 = 50.0
        breadth_note = "시장 전체 폭 데이터 미연결 상태로 중립(50점)으로 반영되었습니다."
        m_metrics = {}

    st21, lbl21 = classify_score(s21)
    results.append(
        TechniqueResult(
            id="vol_market_breadth",
            name="등락주선(ADL) & 시장 폭",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s21,
            status=st21,
            signal_label=lbl21,
            summary_easy=(
                f"내 종목뿐 아니라 한국 주식시장 전체 분위기가 건강한지 확인해요. {breadth_note}"
            ),
            up_condition="시장 전반의 상승 종목 수가 늘며 지수와 종목이 함께 20봉선 위에서 강세를 보이면 점수가 올라가요.",
            down_condition="시장 전체 하락 종목이 늘어나고 맥클렐런/지수 추세가 꺾이면 시장 역풍으로 점수가 내려가요.",
            metrics=m_metrics,
        )
    )

    return results
