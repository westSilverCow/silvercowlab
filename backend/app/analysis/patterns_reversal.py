from typing import List
import numpy as np
import pandas as pd

from app.analysis.helpers import fmt_pct, fmt_price, pct_diff
from app.analysis.pattern_helpers import active_pattern, na_pattern
from app.analysis.pivots import detect_zigzag_pivots
from app.models.schemas import TechniqueResult

CATEGORY_KEY = "reversal"
CATEGORY_NAME = "2. 가격 차트 패턴 — 반전형"


def evaluate_reversal_patterns(df: pd.DataFrame) -> List[TechniqueResult]:
    """Evaluate all 8 reversal chart patterns."""
    n = len(df)
    df_win = df.tail(min(n, 160))
    c_now = float(df_win["Close"].iloc[-1])
    vol_now = float(df_win["Volume"].iloc[-1])
    vol_avg = float(df_win["Volume"].rolling(20, min_periods=1).mean().iloc[-1])
    vol_boost = vol_now >= vol_avg * 1.25

    pivots = detect_zigzag_pivots(df_win, pct_threshold=0.035)
    highs = [p for p in pivots if p.kind == "H"]
    lows = [p for p in pivots if p.kind == "L"]
    results: List[TechniqueResult] = []

    # 1. Head and Shoulders (Bearish)
    hs_res = None
    if len(highs) >= 3 and len(lows) >= 2:
        h1, h2, h3 = highs[-3], highs[-2], highs[-1]
        l_between = [l for l in lows if h1.index < l.index < h3.index]
        if (
            h2.price > h1.price * 1.025
            and h2.price > h3.price * 1.025
            and abs(h1.price - h3.price) / max(1.0, h2.price) <= 0.065
            and len(l_between) >= 2
        ):
            neck = float(np.mean([l_between[0].price, l_between[-1].price]))
            if c_now < neck * 0.995:
                sc = 18.0 if vol_boost else 24.0
                hs_res = active_pattern(
                    "rev_head_shoulders",
                    "헤드 앤 숄더 (Head & Shoulders)",
                    CATEGORY_NAME,
                    CATEGORY_KEY,
                    sc,
                    f"세 봉우리 중 가운데(머리 {fmt_price(h2.price)})가 가장 높은 뒤 목선({fmt_price(neck)})을 아래로 이탈한 하락 반전 패턴이에요.",
                    f"목선 {fmt_price(neck)}({fmt_pct(pct_diff(c_now, neck))}) 위로 다시 올라가야 하락 패턴 경고가 해제돼요.",
                    f"반등 없이 직전 저점 아래로 내려가면 패턴 높이만큼의 이론적 대칭 변동폭까지 약세가 이어질 수 있어요.",
                    {"neckline": round(neck, 1), "head": round(h2.price, 1), "state": "하향 이탈"},
                    state_note="패턴 완성",
                )
            elif c_now <= h3.price * 1.01:
                hs_res = active_pattern(
                    "rev_head_shoulders",
                    "헤드 앤 숄더 (Head & Shoulders)",
                    CATEGORY_NAME,
                    CATEGORY_KEY,
                    36.0,
                    f"오른쪽 어깨({fmt_price(h3.price)})를 만들며 목선({fmt_price(neck)}) 방어 시험 중인 헤드앤숄더 후보 구간이에요.",
                    f"오른쪽 어깨 고점({fmt_price(h3.price)}) 위로 뚫고 올라가면 하락 패턴 우려는 사라져요.",
                    f"목선 {fmt_price(neck)}({fmt_pct(pct_diff(c_now, neck))}) 아래로 깨지면 하락 반전이 확정돼요.",
                    {"neckline": round(neck, 1), "head": round(h2.price, 1), "state": "형성 중"},
                    state_note="형성 중",
                )
    results.append(
        hs_res
        or na_pattern(
            "rev_head_shoulders",
            "헤드 앤 숄더 (Head & Shoulders)",
            CATEGORY_NAME,
            CATEGORY_KEY,
            "최근 차트에서 세 개의 산과 목선이 뚜렷한 헤드 앤 숄더 하락 반전 패턴은 발견되지 않았어요.",
            "특이 하락 패턴이 없어 점수에 감점을 주지 않았어요.",
            "가운데 큰 고점 뒤 낮은 오른쪽 어깨가 생기고 목선을 하향 이탈하면 20점대 하락 반전 경고가 뜹니다.",
        )
    )

    # 2. Inverse Head and Shoulders (Bullish)
    ihs_res = None
    if len(lows) >= 3 and len(highs) >= 2:
        l1, l2, l3 = lows[-3], lows[-2], lows[-1]
        h_between = [h for h in highs if l1.index < h.index < l3.index]
        if (
            l2.price < l1.price * 0.975
            and l2.price < l3.price * 0.975
            and abs(l1.price - l3.price) / max(1.0, l2.price) <= 0.065
            and len(h_between) >= 2
        ):
            neck = float(np.mean([h_between[0].price, h_between[-1].price]))
            if c_now > neck * 1.005:
                sc = 88.0 if vol_boost else 80.0
                ihs_res = active_pattern(
                    "rev_inv_head_shoulders",
                    "역헤드 앤 숄더 (Inverse H&S)",
                    CATEGORY_NAME,
                    CATEGORY_KEY,
                    sc,
                    f"가운데 바닥({fmt_price(l2.price)})을 가장 깊게 찍은 뒤 목선({fmt_price(neck)})을 위로 돌파한 강력한 상승 반전 패턴이에요!",
                    f"목선 {fmt_price(neck)} 위에서 눌림목 지지를 받으면 본격 상승 추세로 90점대 신뢰도를 유지해요.",
                    f"목선 {fmt_price(neck)}({fmt_pct(pct_diff(c_now, neck))}) 아래로 다시 밀리면 돌파 실패 위험이 있어요.",
                    {"neckline": round(neck, 1), "head_low": round(l2.price, 1), "state": "상향 돌파"},
                    state_note="돌파 완성",
                )
            elif c_now >= l3.price * 0.99:
                ihs_res = active_pattern(
                    "rev_inv_head_shoulders",
                    "역헤드 앤 숄더 (Inverse H&S)",
                    CATEGORY_NAME,
                    CATEGORY_KEY,
                    68.0,
                    f"오른쪽 바닥({fmt_price(l3.price)})을 다지며 목선({fmt_price(neck)}) 돌파를 준비하는 역헤드앤숄더 형성 중이에요.",
                    f"목선 {fmt_price(neck)}({fmt_pct(pct_diff(c_now, neck))})를 거래량과 함께 돌파하면 85점+ 상승 반전이 완성돼요!",
                    f"오른쪽 바닥 {fmt_price(l3.price)} 아래로 깨지면 바닥 패턴이 무산돼요.",
                    {"neckline": round(neck, 1), "head_low": round(l2.price, 1), "state": "형성 중"},
                    state_note="돌파 대기",
                )
    results.append(
        ihs_res
        or na_pattern(
            "rev_inv_head_shoulders",
            "역헤드 앤 숄더 (Inverse H&S)",
            CATEGORY_NAME,
            CATEGORY_KEY,
            "최근 차트에서 3개 바닥(가운데가 가장 낮은 형태)의 역헤드 앤 숄더 패턴은 나타나지 않았어요.",
            "하락 말기에 3개 저점 형성 후 목선을 거래량 동반 돌파하면 85점+ 강한 상승 반전 점수가 켜져요.",
            "역헤드앤숄더 미감지 상태이므로 해당 패턴으로 인한 감점 요인은 없습니다.",
        )
    )

    # 3. Double Top (M-shape, Bearish)
    dt_res = None
    if len(highs) >= 2:
        h1, h2 = highs[-2], highs[-1]
        mids = [l for l in lows if h1.index < l.index < h2.index]
        if mids and abs(h1.price - h2.price) / max(1.0, h1.price) <= 0.038:
            neck = mids[-1].price
            if c_now < neck * 0.995:
                dt_res = active_pattern(
                    "rev_double_top",
                    "이중 천장형 (Double Top · M자)",
                    CATEGORY_NAME,
                    CATEGORY_KEY,
                    22.0,
                    f"비슷한 고점({fmt_price(h1.price)}, {fmt_price(h2.price)})에서 두 번 막힌 뒤 중간 바닥({fmt_price(neck)})을 깬 M자 하락 반전이에요.",
                    f"목선 {fmt_price(neck)} 위로 회복해야 하락 경고가 풀려요.",
                    f"추가 하락 시 M자 높이만큼 하락 압력이 이어질 수 있어요.",
                    {"peak1": round(h1.price, 1), "peak2": round(h2.price, 1), "neckline": round(neck, 1), "state": "하향 이탈"},
                    state_note="패턴 완성",
                )
            elif c_now <= max(h1.price, h2.price) * 1.005:
                dt_res = active_pattern(
                    "rev_double_top",
                    "이중 천장형 (Double Top · M자)",
                    CATEGORY_NAME,
                    CATEGORY_KEY,
                    40.0,
                    f"두 번째 고점({fmt_price(h2.price)}) 부근에서 저항을 확인 중인 이중 천장 후보예요.",
                    f"쌍봉 고점 {fmt_price(max(h1.price, h2.price))} 위로 뚫으면 M자 우려 대신 신고가 돌파로 전환!",
                    f"중간 저점 {fmt_price(neck)}({fmt_pct(pct_diff(c_now, neck))}) 이탈 시 20점대 하락 반전이 확정돼요.",
                    {"peak1": round(h1.price, 1), "peak2": round(h2.price, 1), "neckline": round(neck, 1), "state": "형성 중"},
                    state_note="이탈 주의",
                )
    results.append(
        dt_res
        or na_pattern(
            "rev_double_top",
            "이중 천장형 (Double Top · M자)",
            CATEGORY_NAME,
            CATEGORY_KEY,
            "최근 흐름에서 비슷한 가격대의 쌍봉(M자) 하락 패턴은 감지되지 않았어요.",
            "비슷한 고점을 두 번 찍더라도 두 번째 고점을 뚫고 오르면 오히려 돌파 신호가 됩니다.",
            "두 차례 고점 저항 뒤 중간 저점을 깨고 내려오면 20점대 하락 경고가 발생해요.",
        )
    )

    # 4. Double Bottom (W-shape, Bullish)
    db_res = None
    if len(lows) >= 2:
        l1, l2 = lows[-2], lows[-1]
        mids = [h for h in highs if l1.index < h.index < l2.index]
        if mids and abs(l1.price - l2.price) / max(1.0, l1.price) <= 0.038:
            neck = mids[-1].price
            if c_now > neck * 1.005:
                sc = 86.0 if vol_boost else 79.0
                db_res = active_pattern(
                    "rev_double_bottom",
                    "이중 바닥형 (Double Bottom · W자)",
                    CATEGORY_NAME,
                    CATEGORY_KEY,
                    sc,
                    f"비슷한 바닥({fmt_price(l1.price)}, {fmt_price(l2.price)})을 두 번 다지고 중간 고점({fmt_price(neck)})을 뚫은 W자 상승 반전이에요!",
                    f"목선 {fmt_price(neck)}을 지지선 삼아 버티면 강한 상승 흐름으로 이어질 수 있어요.",
                    f"목선 {fmt_price(neck)} 아래로 다시 내려오면 W자 돌파 힘이 약해져요.",
                    {"bottom1": round(l1.price, 1), "bottom2": round(l2.price, 1), "neckline": round(neck, 1), "state": "상향 돌파"},
                    state_note="돌파 완성",
                )
            elif c_now >= min(l1.price, l2.price) * 0.995:
                db_res = active_pattern(
                    "rev_double_bottom",
                    "이중 바닥형 (Double Bottom · W자)",
                    CATEGORY_NAME,
                    CATEGORY_KEY,
                    66.0,
                    f"두 번째 바닥({fmt_price(l2.price)})을 다진 뒤 W자 허리({fmt_price(neck)}) 돌파를 노리는 중이에요.",
                    f"중간 고점 {fmt_price(neck)}({fmt_pct(pct_diff(c_now, neck))})를 돌파하면 80점+ W자 상승 반전이 완성돼요!",
                    f"쌍바닥 저점 {fmt_price(min(l1.price, l2.price))} 아래로 깨지면 바닥 다지기가 실패해요.",
                    {"bottom1": round(l1.price, 1), "bottom2": round(l2.price, 1), "neckline": round(neck, 1), "state": "형성 중"},
                    state_note="돌파 대기",
                )
    results.append(
        db_res
        or na_pattern(
            "rev_double_bottom",
            "이중 바닥형 (Double Bottom · W자)",
            CATEGORY_NAME,
            CATEGORY_KEY,
            "최근 구간에서 쌍바닥(W자) 상승 반전 패턴은 형성되지 않았어요.",
            "비슷한 저점을 두 번 확인하고 중간 고점을 돌파하면 80점대 W자 상승 신호가 켜집니다.",
            "미감지 상태이므로 감점 요소는 없습니다.",
        )
    )

    # 5. Triple Top & Bottom
    tb_res = None
    if len(lows) >= 3:
        b1, b2, b3 = lows[-3], lows[-2], lows[-1]
        if (max(b1.price, b2.price, b3.price) - min(b1.price, b2.price, b3.price)) / max(1.0, b2.price) <= 0.04:
            mids = [h.price for h in highs if b1.index < h.index < b3.index]
            if mids:
                neck = max(mids)
                sc = 88.0 if c_now > neck else 67.0
                tb_res = active_pattern(
                    "rev_triple_top_bottom",
                    "삼중 천장형·삼중 바닥형",
                    CATEGORY_NAME,
                    CATEGORY_KEY,
                    sc,
                    f"세 번 연속 비슷한 바닥({fmt_price(b2.price)} 부근)을 방어한 삼중 바닥 구조예요!",
                    f"저항 목선 {fmt_price(neck)} 위로 돌파하면 신뢰도 높은 장기 반등으로 연결돼요.",
                    f"세 번 지켰던 {fmt_price(min(b1.price, b2.price, b3.price))} 바닥이 깨지면 급락 위험을 주의해야 해요.",
                    {"pattern_type": "삼중 바닥", "support_zone": round(b2.price, 1), "neckline": round(neck, 1)},
                    state_note="돌파 완성" if c_now > neck else "지지 테스트",
                )
    if tb_res is None and len(highs) >= 3:
        t1, t2, t3 = highs[-3], highs[-2], highs[-1]
        if (max(t1.price, t2.price, t3.price) - min(t1.price, t2.price, t3.price)) / max(1.0, t2.price) <= 0.04:
            mids = [l.price for l in lows if t1.index < l.index < t3.index]
            if mids:
                neck = min(mids)
                sc = 18.0 if c_now < neck else 38.0
                tb_res = active_pattern(
                    "rev_triple_top_bottom",
                    "삼중 천장형·삼중 바닥형",
                    CATEGORY_NAME,
                    CATEGORY_KEY,
                    sc,
                    f"세 번 연속 같은 천장({fmt_price(t2.price)} 부근)에서 막힌 삼중 천장 주의 구간이에요.",
                    f"세 번 막혔던 {fmt_price(max(t1.price, t2.price, t3.price))}를 뚫어야 경고가 해제돼요.",
                    f"하단 목선 {fmt_price(neck)} 아래로 밀리면 하락 반전 신뢰도가 커져요.",
                    {"pattern_type": "삼중 천장", "resistance_zone": round(t2.price, 1), "neckline": round(neck, 1)},
                    state_note="하향 이탈" if c_now < neck else "저항 테스트",
                )
    results.append(
        tb_res
        or na_pattern(
            "rev_triple_top_bottom",
            "삼중 천장형·삼중 바닥형",
            CATEGORY_NAME,
            CATEGORY_KEY,
            "세 번 연속 같은 가격대를 두드리는 삼중 천장/바닥 패턴은 현재 출현하지 않았어요.",
            "3중 바닥 지지 후 목선을 상향 돌파하면 85점+ 상승 반전 점수가 부여됩니다.",
            "3중 천장 저항 후 지지 목선이 무너지면 20점 이하 경고가 부여됩니다.",
        )
    )

    # 6. Rounding Bottom (Saucer)
    rb_res = None
    if len(df_win) >= 50:
        df_rb = df_win.tail(min(len(df_win), 90))
        y = df_rb["Close"].to_numpy(dtype=float)
        x = np.linspace(-1.0, 1.0, len(y))
        a, b, c = np.polyfit(x, y, 2)
        y_pred = a * x**2 + b * x + c
        ss_res = float(np.sum((y - y_pred) ** 2))
        ss_tot = float(np.sum((y - np.mean(y)) ** 2))
        r2 = 1.0 - (ss_res / max(1e-6, ss_tot))
        mid_min_idx = int(np.argmin(y))
        left_rim = float(np.max(y[: max(5, len(y) // 4)]))
        right_now = float(y[-1])
        if (
            a > 0
            and r2 >= 0.45
            and 0.2 <= (mid_min_idx / len(y)) <= 0.78
            and right_now > float(np.min(y)) * 1.08
            and right_now >= left_rim * 0.88
        ):
            sc = 82.0 if right_now >= left_rim else 70.0
            rb_res = active_pattern(
                "rev_rounding_bottom",
                "원형 바닥형 (Rounding Bottom)",
                CATEGORY_NAME,
                CATEGORY_KEY,
                sc,
                f"급한 하락 없이 완만한 U자 밥그릇 모양으로 바닥을 다진 뒤 서서히 고개를 드는 원형 바닥형이에요.",
                f"왼쪽 림 고점 {fmt_price(left_rim)}({fmt_pct(pct_diff(c_now, left_rim))})을 넘어서면 장기 상승 전환 신호가 강해져요!",
                f"완만한 곡선 바닥이 깨지고 직전 반등 저점 아래로 떨어지면 패턴이 무산돼요.",
                {"r_squared": round(r2, 2), "left_rim": round(left_rim, 1)},
                state_note="돌파 완성" if right_now >= left_rim else "회복 진행",
            )
    results.append(
        rb_res
        or na_pattern(
            "rev_rounding_bottom",
            "원형 바닥형 (Rounding Bottom)",
            CATEGORY_NAME,
            CATEGORY_KEY,
            "완만한 U자 곡선을 그리는 원형 바닥형(밥그릇 패턴)에는 해당하지 않아요.",
            "하락이 점진적으로 멈추며 U자 바닥을 만든 뒤 출발 고점을 돌파하면 80점대 장기 상승 패턴으로 잡힙니다.",
            "미감지 상태로 점수 감점은 없습니다.",
        )
    )

    # 7. V-Shaped Reversal
    v_res = None
    if len(df_win) >= 20:
        seg = df_win.tail(22)
        closes_v = seg["Close"].to_numpy(dtype=float)
        idx_min_v = int(np.argmin(closes_v))
        idx_max_v = int(np.argmax(closes_v))
        # Bullish V bottom: sharp drop into min_v (between bar 4 and 17), then sharp surge with volume
        if 4 <= idx_min_v <= len(closes_v) - 3:
            pre_peak = float(np.max(closes_v[:idx_min_v]))
            bot_p = float(closes_v[idx_min_v])
            drop_pct = (pre_peak - bot_p) / max(1.0, pre_peak)
            rec_pct = (closes_v[-1] - bot_p) / max(1.0, bot_p)
            if drop_pct >= 0.09 and rec_pct >= 0.08:
                v_res = active_pattern(
                    "rev_v_reversal",
                    "V자 반전형 (V-Shaped Reversal)",
                    CATEGORY_NAME,
                    CATEGORY_KEY,
                    78.0 if vol_boost else 72.0,
                    f"단기 급락(-{drop_pct*100:.1f}%) 직후 별다른 횡보 없이 강하게 튀어 오른(+{rec_pct*100:.1f}%) V자 급반등 패턴이에요!",
                    f"급락 출발점 {fmt_price(pre_peak)}을 회복하면 강세 추세가 이어져요.",
                    f"급반등의 절반 가격({fmt_price((bot_p + closes_v[-1])/2)}) 아래로 도로 밀리면 V자 반등 힘이 식어요.",
                    {"pattern_type": "V자 상승 반전", "drop_pct": round(-drop_pct * 100, 1), "rebound_pct": round(rec_pct * 100, 1)},
                    state_note="급반등 진행",
                )
        # Bearish inverted-V top
        if v_res is None and 4 <= idx_max_v <= len(closes_v) - 3:
            pre_bot = float(np.min(closes_v[:idx_max_v]))
            top_p = float(closes_v[idx_max_v])
            surge_pct = (top_p - pre_bot) / max(1.0, pre_bot)
            fall_pct = (top_p - closes_v[-1]) / max(1.0, top_p)
            if surge_pct >= 0.10 and fall_pct >= 0.09:
                v_res = active_pattern(
                    "rev_v_reversal",
                    "V자 반전형 (역V자 급락 포함)",
                    CATEGORY_NAME,
                    CATEGORY_KEY,
                    24.0,
                    f"단기 급등(+{surge_pct*100:.1f}%) 직후 곧바로 급락(-{fall_pct*100:.1f}%)으로 꺾인 역V자 반전 주의 패턴이에요.",
                    f"급락분의 절반 가격 위로 빠르게 복귀해야 하락 충격을 줄일 수 있어요.",
                    f"급락 이전 출발점 {fmt_price(pre_bot)} 아래까지 깨지면 추가 투매 위험이 있어요.",
                    {"pattern_type": "역V자 하락 반전", "surge_pct": round(surge_pct * 100, 1), "drop_pct": round(-fall_pct * 100, 1)},
                    state_note="급락 주의",
                )
    results.append(
        v_res
        or na_pattern(
            "rev_v_reversal",
            "V자 반전형 (V-Shaped Reversal)",
            CATEGORY_NAME,
            CATEGORY_KEY,
            "최근 20봉 내 급락 후 즉각 급반등(V자)이나 급등 후 급락(역V자) 형태는 나타나지 않았어요.",
            "투매 급락 직후 거래량을 동반한 빠른 반등이 나오면 V자 상승 반전으로 포착됩니다.",
            "단기 급등 직후 별다른 지지 없이 급락하는 역V자 형태가 나오면 20점대 하락 반전 경고가 뜹니다.",
        )
    )

    # 8. Island Reversal (Gap down -> cluster -> Gap up, or vice versa)
    isl_res = None
    if len(df_win) >= 12:
        sub = df_win.tail(25)
        h_arr = sub["High"].to_numpy(dtype=float)
        l_arr = sub["Low"].to_numpy(dtype=float)
        for i in range(1, len(sub) - 2):
            # Gap down at i, then gap up at j > i (within recent 5 bars)
            if h_arr[i] < l_arr[i - 1] * 0.996:
                for j in range(max(i + 1, len(sub) - 5), len(sub)):
                    if l_arr[j] > h_arr[j - 1] * 1.004:
                        isl_res = active_pattern(
                            "rev_island_reversal",
                            "섬꼴 반전 (Island Reversal)",
                            CATEGORY_NAME,
                            CATEGORY_KEY,
                            85.0,
                            "하락 갭으로 떨어졌다가 며칠 뒤 상승 갭으로 뛰어올라 중간 봉들이 섬처럼 고립된 강력한 상승 반전 패턴이에요!",
                            f"상승 갭 하단 {fmt_price(h_arr[j-1])} 위를 지키면 추세 반전 힘이 유지돼요.",
                            f"상승 갭이 메워지며 {fmt_price(h_arr[j-1])} 아래로 내려오면 섬꼴 반전 힘이 약해져요.",
                            {"pattern_type": "상승 섬꼴 반전", "gap_support": round(float(h_arr[j - 1]), 1)},
                            state_note="강력 반전",
                        )
                        break
            if isl_res:
                break
            # Gap up at i, then gap down at j > i
            if l_arr[i] > h_arr[i - 1] * 1.004:
                for j in range(max(i + 1, len(sub) - 5), len(sub)):
                    if h_arr[j] < l_arr[j - 1] * 0.996:
                        isl_res = active_pattern(
                            "rev_island_reversal",
                            "섬꼴 반전 (Island Reversal)",
                            CATEGORY_NAME,
                            CATEGORY_KEY,
                            20.0,
                            "상승 갭 뒤 하락 갭이 발생해 고점 구간이 섬처럼 뚝 떨어진 하락 섬꼴 반전 경고예요.",
                            f"하락 갭 상단 {fmt_price(l_arr[j-1])}을 메우고 올라가야 경고가 풀려요.",
                            f"추가 하락으로 직전 저점을 깨면 약세가 길어질 수 있어요.",
                            {"pattern_type": "하락 섬꼴 반전", "gap_resistance": round(float(l_arr[j - 1]), 1)},
                            state_note="하락 경고",
                        )
                        break
            if isl_res:
                break
    results.append(
        isl_res
        or na_pattern(
            "rev_island_reversal",
            "섬꼴 반전 (Island Reversal)",
            CATEGORY_NAME,
            CATEGORY_KEY,
            "최근 구간에 양쪽 빈틈(갭)으로 고립된 섬꼴 반전 패턴은 나타나지 않았어요.",
            "하락 갭 이후 며칠 내 상승 갭으로 뛰어오르면 희귀하지만 강력한 상승 섬꼴 반전으로 점수가 크게 올라가요.",
            "상승 갭 이후 하락 갭으로 고립되는 하락 섬꼴 반전이 발생하면 20점대 경고 신호가 뜹니다.",
        )
    )

    return results
