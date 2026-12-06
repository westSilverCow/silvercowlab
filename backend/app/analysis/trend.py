from typing import List
import pandas as pd

from app.analysis.helpers import classify_score, fmt_pct, fmt_price, pct_diff
from app.analysis.indicators import (
    adx_dmi,
    aroon,
    clamp_score,
    ema,
    ichimoku,
    macd,
    parabolic_sar,
    sma,
    supertrend,
)
from app.models.schemas import TechniqueResult

CATEGORY_KEY = "trend"
CATEGORY_NAME = "5. 추세 추종 보조지표"


def evaluate_trend_techniques(df: pd.DataFrame) -> List[TechniqueResult]:
    """Evaluate all 8 trend-following indicators on the given OHLCV DataFrame."""
    close = df["Close"]
    c_now = float(close.iloc[-1])

    results: List[TechniqueResult] = []

    # 1. SMA & EMA
    sma5 = float(sma(close, 5).iloc[-1])
    sma20 = float(sma(close, 20).iloc[-1])
    sma60 = float(sma(close, 60).iloc[-1])
    sma120 = float(sma(close, 120).iloc[-1])
    ema12 = float(ema(close, 12).iloc[-1])
    ema26 = float(ema(close, 26).iloc[-1])

    above_count = sum([c_now > sma5, c_now > sma20, c_now > sma60, c_now > sma120])
    ema_bias = 10.0 if ema12 > ema26 else -10.0
    # Overheating penalty if stretched too far (>18%) above 20-day SMA
    disp20 = pct_diff(sma20, c_now)
    overheat_pen = max(0.0, (disp20 - 18.0) * 0.8) if disp20 > 18.0 else 0.0
    s1 = clamp_score(25.0 + above_count * 16.0 + ema_bias - overheat_pen)
    st1, lbl1 = classify_score(s1)
    next_up_target = max(sma20, sma60) if c_now < max(sma20, sma60) else sma5 * 1.02
    down_target = min(sma20, sma60) if c_now > min(sma20, sma60) else sma120
    results.append(
        TechniqueResult(
            id="trend_sma_ema",
            name="단순·지수 이동평균선 (SMA & EMA)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s1,
            status=st1,
            signal_label=lbl1,
            summary_easy=(
                f"이동평균선은 최근 주가의 '평균 성적표'예요. 현재 주가({fmt_price(c_now)})는 "
                f"주요 평균선 4개(5·20·60·120봉) 중 {above_count}개 위에 자리 잡고 있어요."
            ),
            up_condition=(
                f"종가가 {fmt_price(next_up_target)}({fmt_pct(pct_diff(c_now, next_up_target))}) 위로 올라 안착하고 "
                f"단기 EMA(12)가 장기 EMA(26)를 웃돌면 점수가 높아져요."
            ),
            down_condition=(
                f"주가가 {fmt_price(down_target)}({fmt_pct(pct_diff(c_now, down_target))}) 아래로 밀리면 "
                f"평균선 지지력이 약해져 점수가 낮아져요."
            ),
            metrics={
                "sma5": round(sma5, 1),
                "sma20": round(sma20, 1),
                "sma60": round(sma60, 1),
                "sma120": round(sma120, 1),
                "disp20_pct": round(disp20, 2),
            },
        )
    )

    # 2. MA Crossovers & Alignment
    sma5_s = sma(close, 5)
    sma20_s = sma(close, 20)
    sma60_s = sma(close, 60)
    full_bull = sma5 > sma20 > sma60
    full_bear = sma5 < sma20 < sma60
    recent_golden = bool(
        len(df) >= 6
        and (sma5_s.iloc[-1] > sma20_s.iloc[-1])
        and (sma5_s.iloc[-6:-1] <= sma20_s.iloc[-6:-1]).any()
    )
    recent_dead = bool(
        len(df) >= 6
        and (sma5_s.iloc[-1] < sma20_s.iloc[-1])
        and (sma5_s.iloc[-6:-1] >= sma20_s.iloc[-6:-1]).any()
    )
    s2 = 50.0
    if full_bull:
        s2 += 32.0
    elif full_bear:
        s2 -= 28.0
    else:
        s2 += 12.0 if sma5 > sma20 else -10.0
    if recent_golden:
        s2 += 14.0
    if recent_dead:
        s2 -= 14.0
    s2 = clamp_score(s2)
    st2, lbl2 = classify_score(s2)
    align_text = "완전 정배열(단기>중기>장기)" if full_bull else ("역배열(단기<중기<장기)" if full_bear else "혼조 배열(전환 과정)")
    results.append(
        TechniqueResult(
            id="trend_ma_cross",
            name="골든크로스·데드크로스 및 이평선 배열",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s2,
            status=st2,
            signal_label=lbl2,
            summary_easy=(
                f"단기·중기·장기 평균선이 예쁘게 위에서부터 순서대로 서 있으면(정배열) 건강한 상승장입니다. "
                f"지금은 '{align_text}' 상태예요."
            ),
            up_condition=(
                f"5봉선({fmt_price(sma5)})이 20봉선({fmt_price(sma20)}) 위로 올라서거나(골든크로스), "
                f"20봉선이 60봉선({fmt_price(sma60)})을 넘으면 80점대 정배열로 도약해요."
            ),
            down_condition=(
                f"5봉선이 20봉선 아래로 꺾이거나(데드크로스), 주가 하락으로 역배열이 고착되면 20~30점대로 떨어져요."
            ),
            metrics={
                "alignment": align_text,
                "recent_golden_cross": recent_golden,
                "recent_dead_cross": recent_dead,
            },
        )
    )

    # 3. MACD
    macd_line, sig_line, hist = macd(close)
    m_now = float(macd_line.iloc[-1])
    sig_now = float(sig_line.iloc[-1])
    h_now = float(hist.iloc[-1])
    h_prev = float(hist.iloc[-2]) if len(hist) >= 2 else h_now
    s3 = 50.0
    s3 += 18.0 if m_now > sig_now else -18.0
    s3 += 15.0 if m_now > 0 else -12.0
    s3 += 12.0 if h_now > h_prev else -10.0
    s3 = clamp_score(s3)
    st3, lbl3 = classify_score(s3)
    results.append(
        TechniqueResult(
            id="trend_macd",
            name="MACD (추세 방향·가속도)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s3,
            status=st3,
            signal_label=lbl3,
            summary_easy=(
                f"MACD는 주가 흐름의 속도와 방향을 같이 재는 계기판이에요. "
                f"{'상방 시그널선이 위에서 힘을 키우고' if m_now > sig_now else '시그널선 아래에서 힘이 눌려'} 있고, "
                f"에너지 막대(히스토그램)는 {'커지는 중' if h_now > h_prev else '줄어드는 중'}입니다."
            ),
            up_condition=(
                f"주가가 {fmt_price(c_now * 1.02)} 이상으로 반등해 MACD선({m_now:,.0f})이 "
                f"시그널선({sig_now:,.0f})과 0선 위로 올라서면 점수가 크게 올라요."
            ),
            down_condition=(
                f"추가 하락으로 MACD선이 시그널선 아래에서 벌어지고 히스토그램이 음(-)으로 커지면 감점돼요."
            ),
            metrics={
                "macd": round(m_now, 2),
                "signal": round(sig_now, 2),
                "histogram": round(h_now, 2),
            },
        )
    )

    # 4. Ichimoku Cloud
    ichi = ichimoku(df)
    tenkan = float(ichi["tenkan"].iloc[-1])
    kijun = float(ichi["kijun"].iloc[-1])
    cloud_top = float(max(ichi["span_a"].iloc[-1], ichi["span_b"].iloc[-1]))
    cloud_bot = float(min(ichi["span_a"].iloc[-1], ichi["span_b"].iloc[-1]))
    chikou_ok = c_now > float(ichi["close_26_ago"].iloc[-1])

    s4 = 45.0
    if c_now > cloud_top:
        s4 += 25.0
        cloud_pos = "구름대 위(맑음)"
    elif c_now >= cloud_bot:
        s4 += 5.0
        cloud_pos = "구름대 내부(안개 구간)"
    else:
        s4 -= 20.0
        cloud_pos = "구름대 아래(저항 벽 아래)"
    s4 += 15.0 if tenkan > kijun else -10.0
    s4 += 12.0 if chikou_ok else -8.0
    s4 = clamp_score(s4)
    st4, lbl4 = classify_score(s4)
    results.append(
        TechniqueResult(
            id="trend_ichimoku",
            name="일목균형표 (구름대)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s4,
            status=st4,
            signal_label=lbl4,
            summary_easy=(
                f"구름대는 주가가 넘어야 할 '매물 벽'이에요. 현재 주가는 '{cloud_pos}'에 있으며, "
                f"단기 기준 흐름(전환선)이 중기선(기준선)보다 {'위에 있어 긍정적' if tenkan > kijun else '아래에 있어 무거운 편'}입니다."
            ),
            up_condition=(
                f"종가가 구름대 상단 {fmt_price(cloud_top)}({fmt_pct(pct_diff(c_now, cloud_top))})를 돌파하고 "
                f"전환선({fmt_price(tenkan)})이 기준선({fmt_price(kijun)}) 위로 가면 80점대 강세 전환!"
            ),
            down_condition=(
                f"구름대 하단 {fmt_price(cloud_bot)}({fmt_pct(pct_diff(c_now, cloud_bot))}) 아래로 밀리면 "
                f"구름대가 위에서 누르는 천장이 되어 점수가 하락해요."
            ),
            metrics={
                "tenkan": round(tenkan, 1),
                "kijun": round(kijun, 1),
                "cloud_top": round(cloud_top, 1),
                "cloud_bottom": round(cloud_bot, 1),
                "cloud_position": cloud_pos,
            },
        )
    )

    # 5. ADX / DMI
    adx_s, pdi_s, mdi_s = adx_dmi(df)
    adx_now = float(adx_s.iloc[-1])
    pdi_now = float(pdi_s.iloc[-1])
    mdi_now = float(mdi_s.iloc[-1])
    s5 = 50.0
    if pdi_now > mdi_now:
        s5 += 18.0 + (18.0 if adx_now >= 25 else 5.0)
        if adx_now >= 40:
            s5 += 8.0
    else:
        s5 -= 15.0 + (18.0 if adx_now >= 25 else 5.0)
    s5 = clamp_score(s5)
    st5, lbl5 = classify_score(s5)
    results.append(
        TechniqueResult(
            id="trend_adx_dmi",
            name="ADX / DMI (추세 힘 측정기)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s5,
            status=st5,
            signal_label=lbl5,
            summary_easy=(
                f"ADX는 '추세가 얼마나 센지(통상 25 이상이면 강한 추세)', +DI/-DI는 '오르는 힘 vs 내리는 힘'을 보여줘요. "
                f"현재 추세 강도는 {adx_now:.1f}이며 {'상승 쪽(+DI)이 우세' if pdi_now > mdi_now else '하락 쪽(-DI)이 우세'}합니다."
            ),
            up_condition=(
                f"+DI({pdi_now:.1f})가 -DI({mdi_now:.1f})를 앞서면서 ADX가 25 이상으로 힘 있게 올라가면 높은 점수를 받아요."
            ),
            down_condition=(
                f"-DI가 +DI를 역전한 채 ADX가 25 위로 올라가면 '강한 하락 추세'로 해석되어 점수가 급락해요."
            ),
            metrics={"adx": round(adx_now, 1), "plus_di": round(pdi_now, 1), "minus_di": round(mdi_now, 1)},
        )
    )

    # 6. Parabolic SAR
    sar_s, sar_up = parabolic_sar(df)
    sar_now = float(sar_s.iloc[-1])
    is_sar_up = bool(sar_up.iloc[-1])
    sar_dist = abs(pct_diff(c_now, sar_now))
    s6 = clamp_score((74.0 + min(14.0, sar_dist)) if is_sar_up else (30.0 - min(12.0, sar_dist)))
    st6, lbl6 = classify_score(s6)
    results.append(
        TechniqueResult(
            id="trend_parabolic_sar",
            name="파라볼릭 SAR (추세 반전 기준점)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s6,
            status=st6,
            signal_label=lbl6,
            summary_easy=(
                f"주가 위나 아래에 찍히는 점으로 상승·하락 추세를 알려주는 나침반이에요. "
                f"현재 점이 주가 {'아래(상승 유지 중)' if is_sar_up else '위(하락 추세 중)'}에 찍혀 있어요."
            ),
            up_condition=(
                f"하락 추세 점 기준선 {fmt_price(sar_now)}({fmt_pct(pct_diff(c_now, sar_now))}) 위로 고가가 돌파하면 상승 전환!"
                if not is_sar_up
                else f"기준선 {fmt_price(sar_now)} 위에서 주가가 꾸준히 오르면 상승 점수가 견고해져요."
            ),
            down_condition=(
                f"저가가 기준선 {fmt_price(sar_now)}({fmt_pct(pct_diff(c_now, sar_now))}) 아래로 내려오면 하락 반전 신호로 30점 이하가 됩니다."
                if is_sar_up
                else f"기준선 {fmt_price(sar_now)}을 넘지 못하고 신저가가 이어지면 점수가 더 낮아져요."
            ),
            metrics={"sar_price": round(sar_now, 1), "uptrend": is_sar_up},
        )
    )

    # 7. Supertrend
    st_line, st_up = supertrend(df)
    st_now = float(st_line.iloc[-1])
    is_st_up = bool(st_up.iloc[-1])
    st_dist = abs(pct_diff(c_now, st_now))
    s7 = clamp_score((76.0 + min(15.0, st_dist)) if is_st_up else (28.0 - min(12.0, st_dist)))
    st7, lbl7 = classify_score(s7)
    results.append(
        TechniqueResult(
            id="trend_supertrend",
            name="수퍼트렌드 (Supertrend)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s7,
            status=st7,
            signal_label=lbl7,
            summary_easy=(
                f"수퍼트렌드는 변동성(ATR)을 감안해 추세선을 자동으로 그려줘요. "
                f"현재 {'상승 추세 구간(녹색 지지선 위)' if is_st_up else '하락 추세 구간(적색 저항선 아래)'}입니다."
            ),
            up_condition=(
                f"종가가 수퍼트렌드 저항선 {fmt_price(st_now)}({fmt_pct(pct_diff(c_now, st_now))}) 위로 돌파 마감하면 75점 이상 상승 전환!"
                if not is_st_up
                else f"지지선 {fmt_price(st_now)} 위를 지키며 상승 흐름을 이어가면 높은 점수가 유지돼요."
            ),
            down_condition=(
                f"종가가 수퍼트렌드 지지선 {fmt_price(st_now)}({fmt_pct(pct_diff(c_now, st_now))}) 아래로 마감하면 20점대 하락 전환 신호가 뜹니다."
                if is_st_up
                else f"저항선 {fmt_price(st_now)} 아래에서 반등 없이 밀리면 약세 점수가 지속돼요."
            ),
            metrics={"supertrend_line": round(st_now, 1), "uptrend": is_st_up},
        )
    )

    # 8. Aroon
    ar_up, ar_dn = aroon(df, 25)
    au = float(ar_up.iloc[-1])
    ad = float(ar_dn.iloc[-1])
    ar_osc = au - ad
    s8 = clamp_score(50.0 + ar_osc * 0.42)
    st8, lbl8 = classify_score(s8)
    results.append(
        TechniqueResult(
            id="trend_aroon",
            name="아룬 지표 (Aroon)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s8,
            status=st8,
            signal_label=lbl8,
            summary_easy=(
                f"아룬은 최근 25개 봉 안에서 '신고가'와 '신저가'가 얼마나 최근에 나왔는지로 추세 신선도를 봐요. "
                f"상승 신호 {au:.0f} vs 하락 신호 {ad:.0f}입니다."
            ),
            up_condition=(
                f"최근 25봉 고점을 새로 돌파하면 Aroon Up이 100으로 올라 85점 이상 강세 점수를 받아요."
            ),
            down_condition=(
                f"최근 25봉 저점을 깨고 내려가면 Aroon Down이 100에 가까워지며 20점 이하로 하락해요."
            ),
            metrics={"aroon_up": round(au, 1), "aroon_down": round(ad, 1), "oscillator": round(ar_osc, 1)},
        )
    )

    return results
