from typing import Dict, List, Tuple
import numpy as np
import pandas as pd

from app.analysis.helpers import classify_score, fmt_pct, fmt_price, pct_diff
from app.analysis.indicators import clamp_score, sma
from app.analysis.pivots import (
    cluster_price_levels,
    compute_volume_profile,
    detect_zigzag_pivots,
)
from app.models.schemas import TechniqueResult

CATEGORY_KEY = "structure"
CATEGORY_NAME = "1. 거시 추세·파동 및 시장 구조 이론"


def evaluate_structure_techniques(
    df: pd.DataFrame,
) -> Tuple[List[TechniqueResult], Dict[str, float]]:
    """Evaluate all 7 macro trend, wave, and market structure techniques.

    Also returns key horizontal price levels (support, resistance, poc) for chart overlay.
    """
    n = len(df)
    close = df["Close"]
    c_now = float(close.iloc[-1])
    vol = df["Volume"]

    # Use recent ~180 bars for medium/macro structural pivots
    df_win = df.tail(min(n, 200))
    pivots = detect_zigzag_pivots(df_win, pct_threshold=0.04)
    highs_piv = [p for p in pivots if p.kind == "H"]
    lows_piv = [p for p in pivots if p.kind == "L"]

    results: List[TechniqueResult] = []

    # 1. Dow Theory (HH/HL vs LH/LL + Volume confirmation)
    s_dow = 50.0
    dow_state = "횡보·전환 탐색"
    if len(highs_piv) >= 2 and len(lows_piv) >= 2:
        h_prev, h_last = highs_piv[-2].price, highs_piv[-1].price
        l_prev, l_last = lows_piv[-2].price, lows_piv[-1].price
        hh = h_last > h_prev * 1.005
        hl = l_last > l_prev * 1.005
        lh = h_last < h_prev * 0.995
        ll = l_last < l_prev * 0.995

        up_bars = df_win[df_win["Close"] >= df_win["Open"]]["Volume"]
        dn_bars = df_win[df_win["Close"] < df_win["Open"]]["Volume"]
        vol_conf = float(up_bars.tail(20).mean()) > float(dn_bars.tail(20).mean()) if len(up_bars) and len(dn_bars) else True

        if hh and hl:
            s_dow = 82.0 if vol_conf else 72.0
            dow_state = "고점·저점 동반 상승 (전형적 상승 주추세)"
        elif hl and not ll:
            s_dow = 66.0 if vol_conf else 60.0
            dow_state = "저점 높아짐 (상승 전환 준비)"
        elif lh and ll:
            s_dow = 20.0 if not vol_conf else 28.0
            dow_state = "고점·저점 동반 하락 (하락 주추세)"
        elif lh:
            s_dow = 38.0
            dow_state = "고점 낮아짐 (상승 탄력 약화)"
    last_high = highs_piv[-1].price if highs_piv else float(df_win["High"].max())
    last_low = lows_piv[-1].price if lows_piv else float(df_win["Low"].min())
    s_dow = clamp_score(s_dow)
    st_dow, lbl_dow = classify_score(s_dow)
    results.append(
        TechniqueResult(
            id="struct_dow",
            name="다우 이론 (Dow Theory)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s_dow,
            status=st_dow,
            signal_label=lbl_dow,
            summary_easy=(
                f"고점과 저점이 계단처럼 함께 올라가는지 확인하는 기본 이론이에요. 현재 구조는 '{dow_state}'입니다."
            ),
            up_condition=f"직전 고점 {fmt_price(last_high)}({fmt_pct(pct_diff(c_now, last_high))})를 거래량을 실어 돌파하면 상승 추세 점수가 올라가요.",
            down_condition=f"직전 저점 {fmt_price(last_low)}({fmt_pct(pct_diff(c_now, last_low))}) 아래로 깨지면 하락 추세 전환으로 20점대까지 내려가요.",
            metrics={"dow_structure": dow_state, "last_swing_high": round(last_high, 1), "last_swing_low": round(last_low, 1)},
        )
    )

    # 2. Elliott Wave Theory (Rule-based ZigZag wave count approximation)
    s_ew = 50.0
    wave_est = "판별 데이터 부족 (추정)"
    if len(pivots) >= 5:
        p_tail = pivots[-5:]
        prices = [p.price for p in p_tail]
        if p_tail[-1].kind == "H" and prices[2] > prices[0] and prices[3] > prices[1] and prices[4] > prices[2]:
            s_ew = 76.0
            wave_est = "상승 충격파(3~5파 진행 추정)"
        elif p_tail[-1].kind == "L" and prices[3] > prices[1] and prices[4] > prices[2] * 0.38:
            s_ew = 65.0
            wave_est = "상승 중 눌림 조정파(2파 또는 4파 추정)"
        elif p_tail[-1].kind == "L" and prices[4] < prices[2] and prices[3] < prices[1]:
            s_ew = 26.0
            wave_est = "하락 파동(A-B-C 하락 진행 추정)"
        else:
            s_ew = 52.0
            wave_est = "복합 조정 · 파동 재편성 구간(추정)"
    s_ew = clamp_score(s_ew)
    st_ew, lbl_ew = classify_score(s_ew)
    results.append(
        TechniqueResult(
            id="struct_elliott",
            name="엘리어트 파동 이론 (규칙 기반 추정)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s_ew,
            status=st_ew,
            signal_label=lbl_ew,
            summary_easy=(
                f"주가가 5번 오르고 3번 쉬는 파동 리듬을 추정해요(주관성이 커서 참고용 추정 모델). 현재 '{wave_est}' 상태입니다."
            ),
            up_condition=f"직전 파동 고점 {fmt_price(last_high)}을 힘 있게 돌파하면 다음 상승 파동 진행으로 점수가 높아져요.",
            down_condition=f"직전 파동 저점 {fmt_price(last_low)}을 하향 이탈하면 상승 파동 카운트가 무효화되며 하락 조정파로 낮아져요.",
            metrics={"wave_estimate": wave_est, "pivot_count": len(pivots)},
        )
    )

    # 3. Wyckoff Method (Accumulation / Markup / Distribution / Markdown)
    df_wy = df_win.tail(min(len(df_win), 80))
    wy_high = float(df_wy["High"].max())
    wy_low = float(df_wy["Low"].min())
    wy_range_pct = ((wy_high - wy_low) / max(1.0, wy_low)) * 100.0
    sma20_now = float(sma(close, 20).iloc[-1])
    sma60_now = float(sma(close, 60).iloc[-1])
    vol_recent = float(vol.tail(15).mean())
    vol_base = float(vol.tail(60).mean())

    pos_in_box = (c_now - wy_low) / max(1e-6, wy_high - wy_low)
    if c_now > sma20_now > sma60_now and pos_in_box >= 0.72:
        wy_phase = "상승 국면 (Markup)"
        s_wy = 80.0
    elif wy_range_pct <= 22.0 and pos_in_box >= 0.45 and vol_recent >= vol_base * 0.9:
        wy_phase = "매집·바닥 다지기 (Accumulation)"
        s_wy = 68.0
    elif pos_in_box >= 0.70 and c_now < sma20_now and vol_recent > vol_base * 1.1:
        wy_phase = "고점 분산 주의 (Distribution)"
        s_wy = 34.0
    elif c_now < sma20_now < sma60_now and pos_in_box <= 0.35:
        wy_phase = "하락 국면 (Markdown)"
        s_wy = 24.0
    else:
        wy_phase = "박스권 힘겨루기 (재매집/분산 탐색)"
        s_wy = 52.0
    s_wy = clamp_score(s_wy)
    st_wy, lbl_wy = classify_score(s_wy)
    results.append(
        TechniqueResult(
            id="struct_wyckoff",
            name="와이코프 매매법 (세력 국면 추적)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s_wy,
            status=st_wy,
            signal_label=lbl_wy,
            summary_easy=(
                f"큰손들이 주식을 모으고 있는지(매집), 올리고 있는지(상승), 팔고 있는지(분산) 4단계로 봐요. 현재 '{wy_phase}'으로 보입니다."
            ),
            up_condition=f"박스권 상단 {fmt_price(wy_high)}({fmt_pct(pct_diff(c_now, wy_high))})를 평균 이상 거래량으로 돌파하면 본격 상승 국면(80점+) 진입!",
            down_condition=f"박스권 하단 {fmt_price(wy_low)}({fmt_pct(pct_diff(c_now, wy_low))})를 거래량과 함께 이탈하면 하락 국면으로 내려가요.",
            metrics={"wyckoff_phase": wy_phase, "box_high": round(wy_high, 1), "box_low": round(wy_low, 1)},
        )
    )

    # 4. Fibonacci Retracement & Extension
    df_fib = df.tail(min(n, 120))
    f_high = float(df_fib["High"].max())
    f_low = float(df_fib["Low"].min())
    f_span = max(1e-6, f_high - f_low)
    retrace_ratio = (f_high - c_now) / f_span  # 0 = at high, 0.382 = 38.2% pulled back, 0.618 = 61.8% pulled back
    fib_382 = f_high - f_span * 0.382
    fib_500 = f_high - f_span * 0.500
    fib_618 = f_high - f_span * 0.618
    fib_ext_127 = f_high + f_span * 0.272

    if retrace_ratio <= 0.15:
        s_fib = 76.0
        fib_note = "고점 부근 강세 유지(돌파 시 피보나치 확장 기준선 구간)"
    elif retrace_ratio <= 0.40:
        s_fib = 72.0
        fib_note = "황금 되돌림 23.6~38.2% 얕은 조정(강한 지지 방어)"
    elif retrace_ratio <= 0.63:
        s_fib = 58.0
        fib_note = "핵심 황금비율 50~61.8% 지지 테스트 구간"
    elif retrace_ratio <= 0.80:
        s_fib = 38.0
        fib_note = "61.8% 황금 지지선 하회(추세 약화 주의)"
    else:
        s_fib = 24.0
        fib_note = "직전 저점 근처까지 깊게 밀린 상태"
    s_fib = clamp_score(s_fib)
    st_fib, lbl_fib = classify_score(s_fib)
    results.append(
        TechniqueResult(
            id="struct_fibonacci",
            name="피보나치 되돌림·확장",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s_fib,
            status=st_fib,
            signal_label=lbl_fib,
            summary_easy=(
                f"최근 고점({fmt_price(f_high)})과 저점({fmt_price(f_low)}) 사이에서 황금비율(38.2%·50%·61.8%) 지지 여부를 봐요. 지금은 '{fib_note}'입니다."
            ),
            up_condition=f"되돌림 38.2% 선({fmt_price(fib_382)}) 위를 지키며 고점 {fmt_price(f_high)}을 넘으면 확장 기준선 {fmt_price(fib_ext_127)}까지 시야가 열려요.",
            down_condition=f"최후의 황금 지지선 61.8%({fmt_price(fib_618)}) 아래로 밀리면 반등 힘이 크게 약해져요.",
            metrics={
                "fib_high": round(f_high, 1),
                "fib_low": round(f_low, 1),
                "fib_382": round(fib_382, 1),
                "fib_500": round(fib_500, 1),
                "fib_618": round(fib_618, 1),
                "retracement_pct": round(retrace_ratio * 100.0, 1),
            },
        )
    )

    # 5. Gann Theory (Rule-based 1x1 price-time slope & cycle window approximation)
    win_gann = min(n, 45)
    df_g = df.tail(win_gann)
    idx_min = int(np.argmin(df_g["Low"].to_numpy()))
    p_min = float(df_g["Low"].iloc[idx_min])
    bars_elapsed = max(1, (win_gann - 1) - idx_min)
    # Normalized 1x1 step: 0.4% per bar as balanced geometric angle baseline
    gann_1x1_price = p_min * (1.0 + 0.004 * bars_elapsed)
    gann_diff = pct_diff(gann_1x1_price, c_now)
    in_turn_window = bars_elapsed in {14, 15, 21, 22, 30, 31, 44, 45}
    s_gann = clamp_score(52.0 + gann_diff * 2.5 + (4.0 if c_now >= gann_1x1_price else -4.0))
    st_gann, lbl_gann = classify_score(s_gann)
    results.append(
        TechniqueResult(
            id="struct_gann",
            name="갠 이론 (가격·시간 균형 추정)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s_gann,
            status=st_gann,
            signal_label=lbl_gann,
            summary_easy=(
                f"시간이 흐른 만큼 가격도 균형 각도(1x1선, 약 {fmt_price(gann_1x1_price)}) 위에서 오르고 있는지 보는 참고용 기법이에요. "
                + ("특히 주요 시간 주기(전환 창) 근처에 와 있어 방향 변동에 유의하세요." if in_turn_window else f"현재 균형선 대비 {fmt_pct(gann_diff)} 위치입니다.")
            ),
            up_condition=f"갠 1x1 균형선({fmt_price(gann_1x1_price)}) 위에서 기울기를 유지하면 상승 리듬 점수가 올라가요.",
            down_condition=f"갠 1x1 균형선 아래로 떨어져 시간 대비 가격 탄력이 처지면 점수가 낮아져요.",
            metrics={"gann_1x1_ref": round(gann_1x1_price, 1), "bars_from_low": bars_elapsed, "time_cycle_window": in_turn_window},
        )
    )

    # 6. Support, Resistance & Trendlines
    sup_candidates = [lvl for lvl, _ in cluster_price_levels([p.price for p in lows_piv], 0.025) if lvl < c_now * 0.995]
    res_candidates = [lvl for lvl, _ in cluster_price_levels([p.price for p in highs_piv], 0.025) if lvl > c_now * 1.005]
    nearest_sup = max(sup_candidates) if sup_candidates else float(df_win["Low"].min())
    nearest_res = min(res_candidates) if res_candidates else float(df_win["High"].max())

    # Linear regression trendline over last 40 bars
    reg_len = min(n, 40)
    y_reg = close.tail(reg_len).to_numpy(dtype=float)
    x_reg = np.arange(reg_len, dtype=float)
    slope, intercept = np.polyfit(x_reg, y_reg, 1)
    trendline_now = float(slope * (reg_len - 1) + intercept)
    slope_pct_per_bar = (slope / max(1.0, float(np.mean(y_reg)))) * 100.0

    sup_dist = abs(pct_diff(c_now, nearest_sup))
    res_dist = abs(pct_diff(c_now, nearest_res))
    s_sr = 50.0 + (18.0 if slope_pct_per_bar > 0.08 else (-15.0 if slope_pct_per_bar < -0.08 else 0.0))
    s_sr += 10.0 if c_now >= trendline_now else -8.0
    if res_dist > sup_dist * 1.4:
        s_sr += 8.0  # closer to support with room up to resistance
    elif sup_dist > res_dist * 1.8:
        s_sr -= 6.0  # right below resistance ceiling
    s_sr = clamp_score(s_sr)
    st_sr, lbl_sr = classify_score(s_sr)
    results.append(
        TechniqueResult(
            id="struct_support_resistance",
            name="지지선·저항선 및 추세선",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s_sr,
            status=st_sr,
            signal_label=lbl_sr,
            summary_easy=(
                f"과거에 주가가 자주 멈췄던 바닥(지지선 약 {fmt_price(nearest_sup)})과 천장(저항선 약 {fmt_price(nearest_res)})을 찾았어요. "
                f"추세선 방향은 {'우상향' if slope_pct_per_bar > 0.05 else ('우하향' if slope_pct_per_bar < -0.05 else '수평')}입니다."
            ),
            up_condition=f"가까운 저항선 {fmt_price(nearest_res)}({fmt_pct(pct_diff(c_now, nearest_res))})를 뚫고 올라서면 위쪽 길이 열려 75점 이상!",
            down_condition=f"가까운 지지선 {fmt_price(nearest_sup)}({fmt_pct(pct_diff(c_now, nearest_sup))})가 무너지면 다음 바닥까지 열려 감점돼요.",
            metrics={
                "nearest_support": round(nearest_sup, 1),
                "nearest_resistance": round(nearest_res, 1),
                "trendline_slope_pct": round(slope_pct_per_bar, 3),
            },
        )
    )

    # 7. Market Profile / Volume Profile (POC & Value Area)
    vp = compute_volume_profile(df_win, bins=24)
    poc = vp["poc"]
    vah = vp["vah"]
    val = vp["val"]
    if c_now > vah:
        s_vp = 80.0
        vp_msg = f"가장 거래가 많이 터진 매물대(POC {fmt_price(poc)})와 핵심 가치영역({fmt_price(vah)})을 모두 뚫고 위에 올라섰어요!"
    elif c_now >= poc:
        s_vp = 66.0
        vp_msg = f"최대 매물대(POC {fmt_price(poc)}) 위에 자리 잡아 아래에서 매물대 지지를 받기 좋은 위치예요."
    elif c_now >= val:
        s_vp = 44.0
        vp_msg = f"최대 매물대(POC {fmt_price(poc)}) 바로 아래에 있어, 올라갈 때 본전 매물 소화 과정이 필요해요."
    else:
        s_vp = 28.0
        vp_msg = f"주요 매물대({fmt_price(val)}~{fmt_price(vah)}) 아래로 내려가 위에 두꺼운 매물 벽이 쌓여 있는 상태예요."
    s_vp = clamp_score(s_vp)
    st_vp, lbl_vp = classify_score(s_vp)
    results.append(
        TechniqueResult(
            id="struct_volume_profile",
            name="거래량 프로파일 (매물대·POC)",
            category=CATEGORY_NAME,
            category_key=CATEGORY_KEY,
            score=s_vp,
            status=st_vp,
            signal_label=lbl_vp,
            summary_easy=vp_msg,
            up_condition=f"최대 매물대 {fmt_price(poc)} 및 상단 {fmt_price(vah)} 위로 올라서면 아래 매물대가 든든한 바닥이 돼요.",
            down_condition=f"매물대 하단 {fmt_price(val)} 아래로 밀리면 위쪽 매물 전체가 저항 벽으로 변해 점수가 내려가요.",
            metrics={"poc_price": poc, "value_area_high": vah, "value_area_low": val},
        )
    )

    key_levels = {
        "support": round(nearest_sup, 1),
        "resistance": round(nearest_res, 1),
        "poc": round(poc, 1),
    }
    return results, key_levels
