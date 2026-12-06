from typing import List
import numpy as np
import pandas as pd

from app.analysis.helpers import fmt_pct, fmt_price, pct_diff
from app.analysis.pattern_helpers import active_pattern, fit_line_pct, na_pattern
from app.analysis.pivots import detect_zigzag_pivots
from app.models.schemas import TechniqueResult

CATEGORY_KEY = "continuation"
CATEGORY_NAME = "3. 가격 차트 패턴 — 지속형"


def evaluate_continuation_patterns(df: pd.DataFrame) -> List[TechniqueResult]:
    """Evaluate all 7 continuation chart patterns."""
    n = len(df)
    df_win = df.tail(min(n, 160))
    c_now = float(df_win["Close"].iloc[-1])
    vol_now = float(df_win["Volume"].iloc[-1])
    vol_avg = float(df_win["Volume"].rolling(20, min_periods=1).mean().iloc[-1])
    vol_boost = vol_now >= vol_avg * 1.25

    # Compute upper/lower boundary slopes over recent 35-bar window for triangle/wedge/rectangle
    df_tri = df_win.tail(min(len(df_win), 40))
    pivots = detect_zigzag_pivots(df_tri, pct_threshold=0.025)
    highs = [p for p in pivots if p.kind == "H"]
    lows = [p for p in pivots if p.kind == "L"]

    upper_slope, upper_end = (0.0, float(df_tri["High"].max()))
    lower_slope, lower_end = (0.0, float(df_tri["Low"].min()))
    has_bounds = False
    if len(highs) >= 2 and len(lows) >= 2:
        ref = float(df_tri["Close"].mean())
        upper_slope, upper_end = fit_line_pct(
            np.array([p.index for p in highs[-3:]], dtype=float),
            np.array([p.price for p in highs[-3:]], dtype=float),
            ref,
        )
        lower_slope, lower_end = fit_line_pct(
            np.array([p.index for p in lows[-3:]], dtype=float),
            np.array([p.price for p in lows[-3:]], dtype=float),
            ref,
        )
        has_bounds = upper_end >= lower_end * 0.98

    results: List[TechniqueResult] = []

    # 1. Symmetrical Triangle (upper sloping down, lower sloping up, converging)
    sym_res = None
    if has_bounds and upper_slope <= -0.05 and lower_slope >= 0.05:
        if c_now > upper_end * 1.004:
            sym_res = active_pattern(
                "cont_sym_triangle",
                "대칭 삼각형 (Symmetrical Triangle)",
                CATEGORY_NAME,
                CATEGORY_KEY,
                83.0 if vol_boost else 76.0,
                f"위아래 변동폭이 점점 좁아지다 상단 저항선({fmt_price(upper_end)})을 위로 뚫고 나온 대칭 삼각형 상방 돌파예요!",
                f"돌파한 상단선 {fmt_price(upper_end)} 위를 지키면 수렴했던 에너지가 추세 상승으로 이어져요.",
                f"{fmt_price(upper_end)} 안으로 다시 밀리면 돌파 속임수(불 트랩) 주의!",
                {"upper_line": round(upper_end, 1), "lower_line": round(lower_end, 1), "state": "상방 돌파"},
                state_note="상방 돌파",
            )
        elif c_now < lower_end * 0.996:
            sym_res = active_pattern(
                "cont_sym_triangle",
                "대칭 삼각형 (Symmetrical Triangle)",
                CATEGORY_NAME,
                CATEGORY_KEY,
                24.0,
                f"대칭 삼각형 수렴 끝에서 하단 지지선({fmt_price(lower_end)}) 아래로 꺾여 나온 하방 이탈이에요.",
                f"하단선 {fmt_price(lower_end)} 위로 빠르게 복귀해야 하락 확산 우려가 줄어요.",
                f"삼각형 높이만큼 하락 변동성이 이어질 수 있어 주의가 필요해요.",
                {"upper_line": round(upper_end, 1), "lower_line": round(lower_end, 1), "state": "하방 이탈"},
                state_note="하방 이탈",
            )
        else:
            sym_res = active_pattern(
                "cont_sym_triangle",
                "대칭 삼각형 (Symmetrical Triangle)",
                CATEGORY_NAME,
                CATEGORY_KEY,
                56.0,
                f"고점은 낮아지고 저점은 높아지며 삼각형 꼭짓점({fmt_price(lower_end)}~{fmt_price(upper_end)})으로 에너지가 모이는 중이에요.",
                f"상단 경계 {fmt_price(upper_end)}({fmt_pct(pct_diff(c_now, upper_end))})를 거래량을 실어 돌파하면 80점대 강세 분출!",
                f"하단 경계 {fmt_price(lower_end)}({fmt_pct(pct_diff(c_now, lower_end))}) 이탈 시 20점대 약세 전환!",
                {"upper_line": round(upper_end, 1), "lower_line": round(lower_end, 1), "state": "수렴 중"},
                state_note="수렴 중",
            )
    results.append(
        sym_res
        or na_pattern(
            "cont_sym_triangle",
            "대칭 삼각형 (Symmetrical Triangle)",
            CATEGORY_NAME,
            CATEGORY_KEY,
            "최근 구간에서 고점과 저점이 동시에 좁아지는 대칭 삼각형 수렴은 감지되지 않았어요.",
            "대칭 삼각형 수렴 후 상단 추세선을 돌파하면 75점+ 에너지 분출 신호가 뜹니다.",
            "대칭 삼각형 수렴 후 하단 지지선을 이탈하면 20점대 약세 분출 경고가 뜹니다.",
        )
    )

    # 2. Ascending & Descending Triangle
    ad_res = None
    if has_bounds:
        if abs(upper_slope) < 0.05 and lower_slope >= 0.06:
            sc = 86.0 if c_now > upper_end * 1.004 else 70.0
            ad_res = active_pattern(
                "cont_asc_desc_triangle",
                "상승·하락 삼각형 (Ascending/Descending)",
                CATEGORY_NAME,
                CATEGORY_KEY,
                sc,
                f"위쪽 저항선({fmt_price(upper_end)})은 수평인데 바닥(저점)이 계속 높아지며 위를 두드리는 '상승 삼각형'이에요!",
                f"수평 저항선 {fmt_price(upper_end)}({fmt_pct(pct_diff(c_now, upper_end))}) 돌파 안착 시 상방 모멘텀 강화 조건이 충족돼요.",
                f"올라오던 하단 추세선 {fmt_price(lower_end)} 아래로 깨지면 상승 삼각형이 무산돼요.",
                {"pattern_type": "상승 삼각형", "flat_resistance": round(upper_end, 1), "rising_support": round(lower_end, 1)},
                state_note="돌파 완성" if c_now > upper_end * 1.004 else "돌파 임박",
            )
        elif abs(lower_slope) < 0.05 and upper_slope <= -0.06:
            sc = 20.0 if c_now < lower_end * 0.996 else 35.0
            ad_res = active_pattern(
                "cont_asc_desc_triangle",
                "상승·하락 삼각형 (Ascending/Descending)",
                CATEGORY_NAME,
                CATEGORY_KEY,
                sc,
                f"아래쪽 지지선({fmt_price(lower_end)})은 버티지만 고점이 점점 낮아져 눌리는 '하락 삼각형' 주의 구간이에요.",
                f"내려오는 저항선 {fmt_price(upper_end)} 위로 뚫고 올라가야 하락 압력이 풀려요.",
                f"수평 지지선 {fmt_price(lower_end)}({fmt_pct(pct_diff(c_now, lower_end))})이 뚫리면 급락 위험이 커져요.",
                {"pattern_type": "하락 삼각형", "falling_resistance": round(upper_end, 1), "flat_support": round(lower_end, 1)},
                state_note="하방 이탈" if c_now < lower_end * 0.996 else "이탈 주의",
            )
    results.append(
        ad_res
        or na_pattern(
            "cont_asc_desc_triangle",
            "상승·하락 삼각형 (Ascending/Descending)",
            CATEGORY_NAME,
            CATEGORY_KEY,
            "한쪽 경계가 수평인 상승 삼각형 또는 하락 삼각형 패턴은 현재 나타나지 않았어요.",
            "수평 천장에 저점이 올라붙는 상승 삼각형이 완성되면 80점대 돌파 신호로 잡힙니다.",
            "수평 바닥에 고점이 내려누르는 하락 삼각형이 나타나면 20~35점 경고가 뜹니다.",
        )
    )

    # 3. Flag Pattern & 4. Pennant Pattern (need sharp flagpole in prior 10~25 bars)
    flag_res = None
    pennant_res = None
    if len(df_win) >= 24:
        pole_df = df_win.iloc[-22:-8]
        cons_df = df_win.iloc[-8:]
        pole_start = float(pole_df["Close"].iloc[0])
        pole_end = float(pole_df["Close"].iloc[-1])
        pole_ret = (pole_end - pole_start) / max(1.0, pole_start)
        cons_high = float(cons_df["High"].max())
        cons_low = float(cons_df["Low"].min())
        cons_range = (cons_high - cons_low) / max(1.0, cons_low)

        xs_c = np.arange(len(cons_df), dtype=float)
        hi_slope_c, hi_end_c = fit_line_pct(xs_c, cons_df["High"].to_numpy(dtype=float), c_now)
        lo_slope_c, lo_end_c = fit_line_pct(xs_c, cons_df["Low"].to_numpy(dtype=float), c_now)

        # Bullish flagpole (>= +9%) followed by tight consolidation (<= 11% range)
        if pole_ret >= 0.09 and cons_range <= 0.12:
            # Flag: parallel gentle counter-slope or flat channel
            if abs(hi_slope_c - lo_slope_c) <= 0.35 and hi_slope_c <= 0.15:
                sc = 84.0 if c_now > hi_end_c else 72.0
                flag_res = active_pattern(
                    "cont_flag",
                    "깃발형 (Flag Pattern)",
                    CATEGORY_NAME,
                    CATEGORY_KEY,
                    sc,
                    f"강한 급등(+{pole_ret*100:.1f}% 깃대) 뒤 좁은 통로에서 숨고르기 중인 전형적 '상승 깃발형'이에요!",
                    f"깃발 상단 {fmt_price(cons_high)}({fmt_pct(pct_diff(c_now, cons_high))})을 돌파하면 깃대만큼 추가 상승을 노릴 수 있어요.",
                    f"깃발 하단 {fmt_price(cons_low)} 아래로 밀리면 단기 숨고르기가 깊은 조정으로 바뀔 수 있어요.",
                    {"pattern_type": "상승 깃발형", "pole_return_pct": round(pole_ret * 100, 1), "flag_high": round(cons_high, 1)},
                    state_note="재상승 돌파" if c_now > hi_end_c else "숨고르기 중",
                )
            # Pennant: converging mini triangle (upper down, lower up)
            elif hi_slope_c < -0.05 and lo_slope_c > 0.05:
                sc = 83.0 if c_now > hi_end_c else 71.0
                pennant_res = active_pattern(
                    "cont_pennant",
                    "페넌트형 (Pennant Pattern)",
                    CATEGORY_NAME,
                    CATEGORY_KEY,
                    sc,
                    f"강한 급등(+{pole_ret*100:.1f}%) 직후 작은 삼각형 모양으로 빠르게 힘을 모으는 '상승 페넌트형'이에요!",
                    f"페넌트 상단 {fmt_price(hi_end_c)} 돌파 시 빠른 추세 재개가 기대돼요.",
                    f"페넌트 하단 {fmt_price(lo_end_c)} 이탈 시 단기 탄력이 꺾여 주의가 필요해요.",
                    {"pattern_type": "상승 페넌트형", "pole_return_pct": round(pole_ret * 100, 1)},
                    state_note="돌파 완성" if c_now > hi_end_c else "에너지 응축",
                )
        # Bearish flagpole (<= -9%)
        elif pole_ret <= -0.09 and cons_range <= 0.12:
            if abs(hi_slope_c - lo_slope_c) <= 0.35 and lo_slope_c >= -0.15:
                sc = 22.0 if c_now < lo_end_c else 35.0
                flag_res = active_pattern(
                    "cont_flag",
                    "깃발형 (Flag Pattern)",
                    CATEGORY_NAME,
                    CATEGORY_KEY,
                    sc,
                    f"큰 하락({pole_ret*100:.1f}%) 뒤 잠깐 약하게 반등하며 쉬어가는 '하락 깃발형' 주의 구간이에요.",
                    f"깃발 상단 {fmt_price(cons_high)}을 강하게 뚫고 나가야 하락 깃발형 경고가 해제돼요.",
                    f"깃발 하단 {fmt_price(cons_low)}이 다시 깨지면 2차 하락이 나올 수 있어요.",
                    {"pattern_type": "하락 깃발형", "pole_return_pct": round(pole_ret * 100, 1)},
                    state_note="하락 재개" if c_now < lo_end_c else "반등 저항",
                )

    results.append(
        flag_res
        or na_pattern(
            "cont_flag",
            "깃발형 (Flag Pattern)",
            CATEGORY_NAME,
            CATEGORY_KEY,
            "급등락(깃대) 뒤 좁은 평행 채널에서 쉬어가는 깃발형 패턴은 현재 감지되지 않았어요.",
            "강한 상승(깃대) 후 좁은 조정 채널 상단을 돌파하면 80점대 추세 재개 점수를 받아요.",
            "큰 하락 뒤 좁은 반등 채널 하단을 깨면 20점대 하락 깃발형 경고가 뜹니다.",
        )
    )
    results.append(
        pennant_res
        or na_pattern(
            "cont_pennant",
            "페넌트형 (Pennant Pattern)",
            CATEGORY_NAME,
            CATEGORY_KEY,
            "급등락 뒤 작은 삼각 깃발 형태로 빠르게 수렴하는 페넌트형 패턴은 현재 나타나지 않았어요.",
            "급등 후 짧은 삼각 수렴 상단을 뚫으면 80점대 단기 추세 지속 신호로 포착됩니다.",
            "급락 후 짧은 삼각 수렴 하단을 이탈하면 20점대 하락 재개 경고로 반영됩니다.",
        )
    )

    # 5. Wedge (Rising Wedge = bearish risk, Falling Wedge = bullish opportunity)
    wedge_res = None
    if has_bounds:
        # Rising wedge: both slopes positive, lower steeper than upper (converging upward)
        if upper_slope >= 0.04 and lower_slope > upper_slope + 0.03:
            sc = 24.0 if c_now < lower_end * 0.996 else 38.0
            wedge_res = active_pattern(
                "cont_wedge",
                "쐐기형 (Rising / Falling Wedge)",
                CATEGORY_NAME,
                CATEGORY_KEY,
                sc,
                "오르긴 하지만 위아래 폭이 위로 갈수록 좁아져 힘이 빠지는 '상승 쐐기형(하방 이탈 주의)'이에요.",
                f"상단선 {fmt_price(upper_end)}을 거래량과 함께 뚫고 가속해야 쐐기 경고가 풀려요.",
                f"하단 추세선 {fmt_price(lower_end)}({fmt_pct(pct_diff(c_now, lower_end))}) 이탈 시 빠르게 하락 전환될 수 있어요.",
                {"pattern_type": "상승 쐐기형", "lower_line": round(lower_end, 1)},
                state_note="하방 이탈" if c_now < lower_end * 0.996 else "이탈 주의",
            )
        # Falling wedge: both slopes negative, upper steeper downward than lower (converging downward)
        elif lower_slope <= -0.04 and upper_slope < lower_slope - 0.03:
            sc = 82.0 if c_now > upper_end * 1.004 else 66.0
            wedge_res = active_pattern(
                "cont_wedge",
                "쐐기형 (Rising / Falling Wedge)",
                CATEGORY_NAME,
                CATEGORY_KEY,
                sc,
                "내려오는 폭이 점점 줄어들며 하방 압력이 약화되는 '하락 쐐기형(상방 전환 후보)'이에요!",
                f"상단 추세선 {fmt_price(upper_end)}({fmt_pct(pct_diff(c_now, upper_end))}) 위로 올라서면 80점+ 반등 추세가 시작돼요.",
                f"하단선 {fmt_price(lower_end)} 아래로 이탈하면 반등 시도가 늦어져요.",
                {"pattern_type": "하락 쐐기형", "upper_line": round(upper_end, 1)},
                state_note="상방 돌파" if c_now > upper_end * 1.004 else "돌파 대기",
            )
    results.append(
        wedge_res
        or na_pattern(
            "cont_wedge",
            "쐐기형 (Rising / Falling Wedge)",
            CATEGORY_NAME,
            CATEGORY_KEY,
            "두 추세선이 같은 방향으로 기울며 좁아지는 쐐기형 패턴은 현재 감지되지 않았어요.",
            "하락하면서 폭이 좁아지는 '하락 쐐기형' 상단 돌파 시 80점대 상승 전환 신호로 작동해요.",
            "상승하면서 폭이 좁아지는 '상승 쐐기형' 하단 이탈 시 25점대 주의 신호가 뜹니다.",
        )
    )

    # 6. Rectangle / Trading Range
    rect_res = None
    df_rect = df_win.tail(min(len(df_win), 45))
    r_high = float(df_rect["High"].iloc[:-2].max()) if len(df_rect) > 5 else float(df_rect["High"].max())
    r_low = float(df_rect["Low"].iloc[:-2].min()) if len(df_rect) > 5 else float(df_rect["Low"].min())
    r_band_pct = ((r_high - r_low) / max(1.0, r_low)) * 100.0
    if 4.0 <= r_band_pct <= 18.0 and len(df_rect) >= 20:
        if c_now > r_high * 1.003:
            rect_res = active_pattern(
                "cont_rectangle",
                "직사각형·박스권 (Rectangle)",
                CATEGORY_NAME,
                CATEGORY_KEY,
                84.0 if vol_boost else 76.0,
                f"오랜 박스권({fmt_price(r_low)}~{fmt_price(r_high)}) 천장을 뚫고 나온 '박스권 상단 돌파'예요!",
                f"돌파한 박스권 천장 {fmt_price(r_high)}을 지지 바닥 삼아 안착하면 추가 상승 여력이 커요.",
                f"{fmt_price(r_high)} 안으로 다시 빠지면 박스권 회귀로 점수가 내려가요.",
                {"box_high": round(r_high, 1), "box_low": round(r_low, 1), "state": "상단 돌파"},
                state_note="상단 돌파",
            )
        elif c_now < r_low * 0.997:
            rect_res = active_pattern(
                "cont_rectangle",
                "직사각형·박스권 (Rectangle)",
                CATEGORY_NAME,
                CATEGORY_KEY,
                22.0,
                f"박스권 바닥({fmt_price(r_low)})을 지키지 못하고 아래로 빠진 '박스권 하방 이탈'이에요.",
                f"기존 박스권 하단 {fmt_price(r_low)} 위로 재진입해야 약세 흐름을 멈출 수 있어요.",
                f"박스권 폭만큼 추가 하락 압력이 이어질 수 있어 주의가 필요해요.",
                {"box_high": round(r_high, 1), "box_low": round(r_low, 1), "state": "하방 이탈"},
                state_note="하방 이탈",
            )
        else:
            pos = (c_now - r_low) / max(1e-6, r_high - r_low)
            sc = 50.0 + (pos - 0.5) * 20.0
            rect_res = active_pattern(
                "cont_rectangle",
                "직사각형·박스권 (Rectangle)",
                CATEGORY_NAME,
                CATEGORY_KEY,
                sc,
                f"{fmt_price(r_low)}~{fmt_price(r_high)} 사이의 직사각형 박스권 안에서 방향을 모색 중이에요(현재 {pos*100:.0f}% 위치).",
                f"박스권 상단 {fmt_price(r_high)}({fmt_pct(pct_diff(c_now, r_high))}) 돌파 시 80점대 추세 확장!",
                f"박스권 하단 {fmt_price(r_low)}({fmt_pct(pct_diff(c_now, r_low))}) 이탈 시 20점대 하락 주의!",
                {"box_high": round(r_high, 1), "box_low": round(r_low, 1), "state": "박스권 진행"},
                state_note="박스권",
            )
    results.append(
        rect_res
        or na_pattern(
            "cont_rectangle",
            "직사각형·박스권 (Rectangle)",
            CATEGORY_NAME,
            CATEGORY_KEY,
            "현재 차트는 일정한 상·하단 박스권(직사각형 횡보) 구간에 해당하지 않아요.",
            "일정한 박스권 상단을 거래량과 함께 돌파하면 80점대 추세 확장 신호가 켜져요.",
            "일정한 박스권 하단 지지선을 깨고 내려오면 20점대 하방 이탈 경고가 뜹니다.",
        )
    )

    # 7. Cup and Handle (William O'Neil)
    ch_res = None
    if len(df_win) >= 45:
        df_ch = df_win.tail(min(len(df_win), 110))
        c_arr = df_ch["Close"].to_numpy(dtype=float)
        # Left rim in first 35%, bottom in middle 25~75%, right rim near 75~92%, handle in last 8~18%
        m = len(c_arr)
        left_zone = c_arr[: max(6, int(m * 0.35))]
        mid_zone = c_arr[int(m * 0.25) : int(m * 0.78)]
        right_zone = c_arr[int(m * 0.70) : int(m * 0.92)]
        handle_zone = c_arr[int(m * 0.85) :]
        if len(left_zone) and len(mid_zone) and len(right_zone) and len(handle_zone):
            left_rim = float(np.max(left_zone))
            cup_bot = float(np.min(mid_zone))
            right_rim = float(np.max(right_zone))
            handle_low = float(np.min(handle_zone))
            cup_depth = (left_rim - cup_bot) / max(1.0, left_rim)
            rim_match = abs(left_rim - right_rim) / max(1.0, left_rim)
            handle_drop = (right_rim - handle_low) / max(1.0, right_rim)

            if 0.10 <= cup_depth <= 0.42 and rim_match <= 0.08 and 0.0 <= handle_drop <= 0.14:
                pivot_buy = max(left_rim, right_rim)
                if c_now >= pivot_buy * 0.998:
                    sc = 90.0 if vol_boost else 83.0
                    ch_res = active_pattern(
                        "cont_cup_handle",
                        "컵 앤 핸들 (Cup & Handle)",
                        CATEGORY_NAME,
                        CATEGORY_KEY,
                        sc,
                        f"완만한 컵 바닥({fmt_price(cup_bot)})을 회복한 뒤 짧은 손잡이 조정을 거쳐 고점({fmt_price(pivot_buy)})을 돌파한 윌리엄 오닐의 대표 강세 패턴이에요!",
                        f"돌파 기준가 {fmt_price(pivot_buy)} 위에서 추세가 이어지면 신고가 랠리 기대감이 높아요.",
                        f"손잡이 하단 {fmt_price(handle_low)} 아래로 내려오면 패턴 돌파가 실패로 돌아가요.",
                        {"cup_depth_pct": round(cup_depth * 100, 1), "pivot_buy": round(pivot_buy, 1), "handle_low": round(handle_low, 1)},
                        state_note="신고가 돌파",
                    )
                elif c_now >= handle_low * 0.99:
                    ch_res = active_pattern(
                        "cont_cup_handle",
                        "컵 앤 핸들 (Cup & Handle)",
                        CATEGORY_NAME,
                        CATEGORY_KEY,
                        72.0,
                        f"U자 컵을 만든 뒤 오른쪽 고점({fmt_price(right_rim)}) 아래에서 짧은 손잡이(눌림)를 만드는 중이에요!",
                        f"손잡이 상단 기준가 {fmt_price(pivot_buy)}({fmt_pct(pct_diff(c_now, pivot_buy))})을 거래량과 돌파하면 90점대 완성!",
                        f"손잡이 바닥 {fmt_price(handle_low)} 이탈 시 컵 앤 핸들 기대감이 약해져요.",
                        {"cup_depth_pct": round(cup_depth * 100, 1), "pivot_buy": round(pivot_buy, 1), "handle_low": round(handle_low, 1)},
                        state_note="손잡이 형성",
                    )
    results.append(
        ch_res
        or na_pattern(
            "cont_cup_handle",
            "컵 앤 핸들 (Cup & Handle)",
            CATEGORY_NAME,
            CATEGORY_KEY,
            "U자형 컵 회복 뒤 짧은 손잡이 조정을 거치는 컵 앤 핸들 패턴은 현재 해당하지 않아요.",
            "컵 회복 후 짧은 손잡이 상단(직전 고점)을 거래량과 함께 돌파하면 85~90점 강력한 상승 신호가 뜹니다.",
            "미감지 상태로, 컵앤핸들 패턴에 의한 감점 요소는 없습니다.",
        )
    )

    return results
