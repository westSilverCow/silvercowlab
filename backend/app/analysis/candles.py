from typing import List, Optional
import pandas as pd

from app.analysis.helpers import classify_score, fmt_price
from app.analysis.indicators import clamp_score, sma
from app.models.schemas import TechniqueResult

CATEGORY_KEY = "candle"
CATEGORY_NAME = "4. 캔들스틱(봉차트) 패턴"


def _candle_stats(row: pd.Series) -> dict[str, float]:
    o = float(row["Open"])
    h = float(row["High"])
    l = float(row["Low"])
    c = float(row["Close"])
    rng = max(1e-6, h - l)
    body = abs(c - o)
    upper = max(0.0, h - max(o, c))
    lower = max(0.0, min(o, c) - l)
    return {
        "o": o,
        "h": h,
        "l": l,
        "c": c,
        "rng": rng,
        "body": body,
        "upper": upper,
        "lower": lower,
        "is_bull": 1.0 if c > o else (-1.0 if c < o else 0.0),
    }


def _prior_trend_dir(df: pd.DataFrame, idx: int, lookback: int = 7) -> str:
    """Return 'up', 'down', or 'flat' prior to bar idx."""
    start = max(0, idx - lookback)
    if idx - start < 3:
        return "flat"
    p_start = float(df["Close"].iloc[start])
    p_end = float(df["Close"].iloc[idx - 1])
    pct = (p_end - p_start) / max(1e-6, p_start)
    if pct >= 0.025:
        return "up"
    if pct <= -0.025:
        return "down"
    return "flat"


def _na_candle(
    tid: str,
    name: str,
    easy_desc: str,
    up_cond: str,
    down_cond: str,
) -> TechniqueResult:
    return TechniqueResult(
        id=tid,
        name=name,
        category=CATEGORY_NAME,
        category_key=CATEGORY_KEY,
        score=None,
        status="na",
        signal_label="미감지 (해당 없음)",
        summary_easy=easy_desc,
        up_condition=up_cond,
        down_condition=down_cond,
        metrics={"detected": False},
    )


def evaluate_candle_techniques(df: pd.DataFrame) -> List[TechniqueResult]:
    """Evaluate all 7 candlestick patterns over the recent 1~3 bars."""
    n = len(df)
    c_now = float(df["Close"].iloc[-1])
    avg_body = float((df["Close"] - df["Open"]).abs().rolling(14, min_periods=1).mean().iloc[-1])
    avg_body = max(avg_body, c_now * 0.004)
    results: List[TechniqueResult] = []

    # 1. Hammer & Shooting Star (scan last 2 bars)
    found_hs: Optional[tuple[str, int, float]] = None
    for offset in [0, 1]:
        idx = n - 1 - offset
        if idx < 3:
            continue
        b = _candle_stats(df.iloc[idx])
        prior = _prior_trend_dir(df, idx)
        if b["body"] <= b["rng"] * 0.35 and b["body"] > 0:
            if b["lower"] >= b["body"] * 2.0 and b["upper"] <= b["body"] * 0.6 and prior == "down":
                found_hs = ("hammer", idx, 82.0 - offset * 4.0)
                break
            if b["upper"] >= b["body"] * 2.0 and b["lower"] <= b["body"] * 0.6 and prior == "up":
                found_hs = ("shooting_star", idx, 22.0 + offset * 4.0)
                break
    if found_hs:
        kind, idx, sc = found_hs
        sc = clamp_score(sc)
        st, lbl = classify_score(sc)
        bar_date = df.index[idx].strftime("%Y-%m-%d")
        is_ham = kind == "hammer"
        results.append(
            TechniqueResult(
                id="candle_hammer_shooting",
                name="망치형·유성형 (Hammer & Shooting Star)",
                category=CATEGORY_NAME,
                category_key=CATEGORY_KEY,
                score=sc,
                status=st,
                signal_label=lbl,
                summary_easy=(
                    f"{bar_date}에 {'하락 끝자락에서 긴 아래꼬리를 달고 말아 올린 망치형(저가 매수세 유입)' if is_ham else '상승 뒤 긴 윗꼬리를 달고 밀린 유성형(고점 차익매물 출회)'}이 포착되었어요!"
                ),
                up_condition=(
                    f"망치형 고점({fmt_price(float(df['High'].iloc[idx]))}) 위로 양봉이 이어지면 상승 반전 신뢰도가 커져요."
                    if is_ham
                    else f"유성형 고점({fmt_price(float(df['High'].iloc[idx]))})을 강한 거래량으로 뚫어내면 약세 경고는 무효화돼요."
                ),
                down_condition=(
                    f"망치형 저점({fmt_price(float(df['Low'].iloc[idx]))}) 아래로 깨지면 반등 시도가 실패하며 하락이 이어져요."
                    if is_ham
                    else f"유성형 저점({fmt_price(float(df['Low'].iloc[idx]))}) 아래로 추가 음봉이 나오면 하락 반전 점수가 굳어져요."
                ),
                metrics={"detected": True, "pattern": "망치형" if is_ham else "유성형", "date": bar_date},
            )
        )
    else:
        results.append(
            _na_candle(
                "candle_hammer_shooting",
                "망치형·유성형 (Hammer & Shooting Star)",
                "최근 2개 봉에서는 추세 끝자락의 망치형이나 유성형이 나타나지 않았어요(종합 점수 왜곡 방지를 위해 미감지 처리).",
                "하락 뒤 긴 아래꼬리(몸통의 2배↑)가 달린 망치형이 출현하면 80점대 반등 신호가 켜져요.",
                "상승 뒤 긴 윗꼬리가 달린 유성형이 출현하면 20점대 고점 주의 신호가 켜져요.",
            )
        )

    # 2. Bullish & Bearish Engulfing
    found_eng: Optional[tuple[str, int, float]] = None
    for offset in [0, 1]:
        idx = n - 1 - offset
        if idx < 3:
            continue
        cur = _candle_stats(df.iloc[idx])
        prv = _candle_stats(df.iloc[idx - 1])
        prior = _prior_trend_dir(df, idx - 1)
        if prv["body"] <= 0 or cur["body"] <= prv["body"] * 1.05:
            continue
        cur_top = max(cur["o"], cur["c"])
        cur_bot = min(cur["o"], cur["c"])
        prv_top = max(prv["o"], prv["c"])
        prv_bot = min(prv["o"], prv["c"])
        engulfs = cur_top >= prv_top and cur_bot <= prv_bot
        if engulfs and prv["is_bull"] < 0 and cur["is_bull"] > 0 and prior != "up":
            found_eng = ("bullish", idx, 85.0 - offset * 4.0)
            break
        if engulfs and prv["is_bull"] > 0 and cur["is_bull"] < 0 and prior != "down":
            found_eng = ("bearish", idx, 20.0 + offset * 4.0)
            break
    if found_eng:
        kind, idx, sc = found_eng
        sc = clamp_score(sc)
        st, lbl = classify_score(sc)
        bar_date = df.index[idx].strftime("%Y-%m-%d")
        is_bull = kind == "bullish"
        results.append(
            TechniqueResult(
                id="candle_engulfing",
                name="장악형 (Engulfing)",
                category=CATEGORY_NAME,
                category_key=CATEGORY_KEY,
                score=sc,
                status=st,
                signal_label=lbl,
                summary_easy=(
                    f"{bar_date}에 직전 캔들 몸통을 통째로 덮어버리는 {'상승 장악형 양봉(매수 세력 역전)' if is_bull else '하락 장악형 음봉(매도 세력 급습)'}이 나왔어요!"
                ),
                up_condition=(
                    f"장악형 양봉 고가({fmt_price(float(df['High'].iloc[idx]))}) 위로 안착하면 추세 전환이 더 강해져요."
                    if is_bull
                    else f"장악형 음봉 시가({fmt_price(float(df['Open'].iloc[idx]))})를 빠르게 회복해야 하락 압력이 풀려요."
                ),
                down_condition=(
                    f"장악형 양봉 시가({fmt_price(float(df['Open'].iloc[idx]))}) 아래로 되돌려지면 반전 힘이 무효화돼요."
                    if is_bull
                    else f"장악형 음봉 저가({fmt_price(float(df['Low'].iloc[idx]))})가 깨지면 추가 하락으로 이어지기 쉬워요."
                ),
                metrics={"detected": True, "pattern": "상승 장악형" if is_bull else "하락 장악형", "date": bar_date},
            )
        )
    else:
        results.append(
            _na_candle(
                "candle_engulfing",
                "장악형 (Engulfing)",
                "최근 2개 봉에서는 앞 봉 몸통을 완전히 감싸는 장악형 캔들이 감지되지 않았어요.",
                "음봉 다음 날 더 큰 양봉으로 몸통을 감싸면 80점대 상승 장악형 신호가 발생해요.",
                "양봉 다음 날 더 큰 음봉으로 덮어버리면 20점대 하락 장악형 경고 신호가 발생해요.",
            )
        )

    # 3. Doji
    found_doji: Optional[tuple[str, int, float]] = None
    for offset in [0, 1]:
        idx = n - 1 - offset
        if idx < 3:
            continue
        b = _candle_stats(df.iloc[idx])
        if b["rng"] > 0 and b["body"] <= b["rng"] * 0.12:
            prior = _prior_trend_dir(df, idx)
            if b["lower"] >= b["rng"] * 0.6 and prior == "down":
                found_doji = ("잠자리형 도지 (Dragonfly)", idx, 72.0)
            elif b["upper"] >= b["rng"] * 0.6 and prior == "up":
                found_doji = ("비석형 도지 (Gravestone)", idx, 30.0)
            elif prior == "up":
                found_doji = ("고점권 도지 (숨고르기)", idx, 44.0)
            elif prior == "down":
                found_doji = ("바닥권 도지 (매도 진정)", idx, 60.0)
            else:
                found_doji = ("십자 도지 (힘의 균형)", idx, 50.0)
            break
    if found_doji:
        label_d, idx, sc = found_doji
        sc = clamp_score(sc)
        st, lbl = classify_score(sc)
        bar_date = df.index[idx].strftime("%Y-%m-%d")
        results.append(
            TechniqueResult(
                id="candle_doji",
                name="도지 (Doji)",
                category=CATEGORY_NAME,
                category_key=CATEGORY_KEY,
                score=sc,
                status=st,
                signal_label=lbl,
                summary_easy=(
                    f"{bar_date}에 시작 가격과 끝 가격이 거의 같은 '{label_d}'가 나와 매수·매도 힘이 팽팽히 맞서고 있어요."
                ),
                up_condition=f"도지 고가({fmt_price(float(df['High'].iloc[idx]))}) 위로 다음 봉이 양봉 마감하면 상승 방향 확정!",
                down_condition=f"도지 저가({fmt_price(float(df['Low'].iloc[idx]))}) 아래로 다음 봉이 음봉 마감하면 하락 방향 확정!",
                metrics={"detected": True, "pattern": label_d, "date": bar_date},
            )
        )
    else:
        results.append(
            _na_candle(
                "candle_doji",
                "도지 (Doji)",
                "최근 2개 봉에서는 시가와 종가가 거의 같은 십자형(도지) 캔들이 나타나지 않았어요.",
                "하락 후 긴 아래꼬리(잠자리형) 도지가 나오면 바닥 반등 기대 점수가 올라가요.",
                "상승 후 긴 윗꼬리(비석형) 도지가 나오면 차익실현 경계 점수로 반영돼요.",
            )
        )

    # 4. Morning Star & Evening Star (3-bar pattern)
    found_star: Optional[tuple[str, int, float]] = None
    if n >= 6:
        for offset in [0, 1]:
            idx = n - 1 - offset
            if idx < 4:
                continue
            b1 = _candle_stats(df.iloc[idx - 2])
            b2 = _candle_stats(df.iloc[idx - 1])
            b3 = _candle_stats(df.iloc[idx])
            prior = _prior_trend_dir(df, idx - 2)
            small_mid = b2["body"] <= max(b1["body"], b3["body"]) * 0.45
            if (
                b1["is_bull"] < 0
                and b1["body"] >= avg_body * 0.8
                and small_mid
                and b3["is_bull"] > 0
                and b3["c"] >= (b1["o"] + b1["c"]) / 2.0
                and prior != "up"
            ):
                found_star = ("morning", idx, 86.0 - offset * 4.0)
                break
            if (
                b1["is_bull"] > 0
                and b1["body"] >= avg_body * 0.8
                and small_mid
                and b3["is_bull"] < 0
                and b3["c"] <= (b1["o"] + b1["c"]) / 2.0
                and prior != "down"
            ):
                found_star = ("evening", idx, 18.0 + offset * 4.0)
                break
    if found_star:
        kind, idx, sc = found_star
        sc = clamp_score(sc)
        st, lbl = classify_score(sc)
        bar_date = df.index[idx].strftime("%Y-%m-%d")
        is_m = kind == "morning"
        results.append(
            TechniqueResult(
                id="candle_star",
                name="샛별형·석별형 (Morning & Evening Star)",
                category=CATEGORY_NAME,
                category_key=CATEGORY_KEY,
                score=sc,
                status=st,
                signal_label=lbl,
                summary_easy=(
                    f"{bar_date} 기준 3개 봉으로 완성된 {'샛별형(어두운 밤 뒤 뜨는 반등 별)' if is_m else '석별형(상승 끝자락의 어두워지는 신호)'} 패턴이 감지되었어요!"
                ),
                up_condition=(
                    f"셋째 날 양봉 고가({fmt_price(float(df['High'].iloc[idx]))}) 위로 이어지면 신뢰도 높은 상승 전환!"
                    if is_m
                    else f"셋째 날 음봉 시가({fmt_price(float(df['Open'].iloc[idx]))})를 돌파해 만회해야 약세 경고가 사라져요."
                ),
                down_condition=(
                    f"둘째 날 별(저점 {fmt_price(float(df['Low'].iloc[idx-1]))})을 깨고 내려가면 패턴이 실패해요."
                    if is_m
                    else f"셋째 날 음봉 저가({fmt_price(float(df['Low'].iloc[idx]))}) 이탈 시 하락 추세 강화!"
                ),
                metrics={"detected": True, "pattern": "샛별형" if is_m else "석별형", "date": bar_date},
            )
        )
    else:
        results.append(
            _na_candle(
                "candle_star",
                "샛별형·석별형 (Morning & Evening Star)",
                "최근 흐름에서 3개 봉 조합(장대봉-작은별-반대장대봉)인 샛별형·석별형은 출현하지 않았어요.",
                "음봉 → 작은 별 → 직전 음봉 절반 이상 회복하는 양봉이 연속 출현하면 85점대 샛별형 신호!",
                "양봉 → 작은 별 → 직전 양봉 절반 이하로 밀리는 음봉이 나오면 20점대 석별형 경고!",
            )
        )

    # 5. Three White Soldiers & Three Black Crows
    found_3: Optional[tuple[str, float]] = None
    if n >= 3:
        b1 = _candle_stats(df.iloc[-3])
        b2 = _candle_stats(df.iloc[-2])
        b3 = _candle_stats(df.iloc[-1])
        if (
            b1["is_bull"] > 0
            and b2["is_bull"] > 0
            and b3["is_bull"] > 0
            and b1["c"] < b2["c"] < b3["c"]
            and b1["body"] >= avg_body * 0.6
            and b2["body"] >= avg_body * 0.6
            and b3["body"] >= avg_body * 0.6
        ):
            found_3 = ("soldiers", 84.0)
        elif (
            b1["is_bull"] < 0
            and b2["is_bull"] < 0
            and b3["is_bull"] < 0
            and b1["c"] > b2["c"] > b3["c"]
            and b1["body"] >= avg_body * 0.6
            and b2["body"] >= avg_body * 0.6
            and b3["body"] >= avg_body * 0.6
        ):
            found_3 = ("crows", 18.0)
    if found_3:
        kind, sc = found_3
        sc = clamp_score(sc)
        st, lbl = classify_score(sc)
        is_s = kind == "soldiers"
        results.append(
            TechniqueResult(
                id="candle_three_soldiers_crows",
                name="적삼병·흑삼병 (3연속 계단 봉)",
                category=CATEGORY_NAME,
                category_key=CATEGORY_KEY,
                score=sc,
                status=st,
                signal_label=lbl,
                summary_easy=(
                    "최근 3개 봉 연속으로 종가가 계단처럼 올라가는 '적삼병(강한 매수 연속)'이 출현했어요!"
                    if is_s
                    else "최근 3개 봉 연속으로 종가가 계단처럼 내려가는 '흑삼병(연속 매도 압력)'이 출현했어요."
                ),
                up_condition=(
                    f"현재가({fmt_price(c_now)})가 직전 봉 고점 위로 이어지면 강한 추세 지속!"
                    if is_s
                    else f"마지막 음봉 시가({fmt_price(float(df['Open'].iloc[-1]))}) 위로 반등해야 연속 하락이 멈춰요."
                ),
                down_condition=(
                    f"3연속 양봉 뒤 윗꼬리가 길어지며 {fmt_price(float(df['Open'].iloc[-1]))} 아래로 밀리면 단기 숨고르기 주의!"
                    if is_s
                    else f"직전 저가({fmt_price(float(df['Low'].iloc[-1]))})를 또 깨면 하락 탄력이 커져요."
                ),
                metrics={"detected": True, "pattern": "적삼병" if is_s else "흑삼병"},
            )
        )
    else:
        results.append(
            _na_candle(
                "candle_three_soldiers_crows",
                "적삼병·흑삼병 (3연속 계단 봉)",
                "최근 3개 봉이 모두 계단식 장대 양봉(적삼병)이나 장대 음봉(흑삼병) 패턴에는 해당하지 않아요.",
                "3개 봉 연속 종가가 높아지는 튼튼한 양봉이 나오면 80점대 적삼병 신호가 켜져요.",
                "3개 봉 연속 종가가 낮아지는 음봉이 이어지면 20점대 흑삼병 주의 신호가 켜져요.",
            )
        )

    # 6. Harami (Bullish & Bearish)
    found_har: Optional[tuple[str, int, float]] = None
    for offset in [0, 1]:
        idx = n - 1 - offset
        if idx < 3:
            continue
        prv = _candle_stats(df.iloc[idx - 1])
        cur = _candle_stats(df.iloc[idx])
        if prv["body"] < avg_body * 0.9 or cur["body"] >= prv["body"] * 0.6:
            continue
        prv_top, prv_bot = max(prv["o"], prv["c"]), min(prv["o"], prv["c"])
        cur_top, cur_bot = max(cur["o"], cur["c"]), min(cur["o"], cur["c"])
        inside = cur_top <= prv_top and cur_bot >= prv_bot
        if inside and prv["is_bull"] < 0 and cur["is_bull"] > 0:
            found_har = ("bullish", idx, 68.0)
            break
        if inside and prv["is_bull"] > 0 and cur["is_bull"] < 0:
            found_har = ("bearish", idx, 36.0)
            break
    if found_har:
        kind, idx, sc = found_har
        sc = clamp_score(sc)
        st, lbl = classify_score(sc)
        bar_date = df.index[idx].strftime("%Y-%m-%d")
        is_b = kind == "bullish"
        results.append(
            TechniqueResult(
                id="candle_harami",
                name="잉태형 (Harami)",
                category=CATEGORY_NAME,
                category_key=CATEGORY_KEY,
                score=sc,
                status=st,
                signal_label=lbl,
                summary_easy=(
                    f"{bar_date}에 큰 봉 품 안에 작은 반대 봉이 들어간 '{'상승 잉태형(하락 멈춤 조짐)' if is_b else '하락 잉태형(상승 힘 둔화)'}'이 나타났어요."
                ),
                up_condition=f"어미 봉 상단({fmt_price(max(float(df['Open'].iloc[idx-1]), float(df['Close'].iloc[idx-1])))})을 돌파하면 반전/지속 확인!",
                down_condition=f"어미 봉 하단({fmt_price(min(float(df['Open'].iloc[idx-1]), float(df['Close'].iloc[idx-1])))}) 아래로 이탈하면 기존 하락/조정 압력이 커져요.",
                metrics={"detected": True, "pattern": "상승 잉태형" if is_b else "하락 잉태형", "date": bar_date},
            )
        )
    else:
        results.append(
            _na_candle(
                "candle_harami",
                "잉태형 (Harami)",
                "최근 2개 봉에서는 큰 봉 안에 작은 반대색 봉이 쏙 들어간 잉태형이 감지되지 않았어요.",
                "큰 음봉 안에 작은 양봉이 들어간 뒤 상단을 돌파하면 반등 신호로 반영돼요.",
                "큰 양봉 안에 작은 음봉이 들어간 뒤 하단을 이탈하면 상승 피로 경고로 반영돼요.",
            )
        )

    # 7. Piercing Pattern & Dark Cloud Cover
    found_pierce: Optional[tuple[str, int, float]] = None
    for offset in [0, 1]:
        idx = n - 1 - offset
        if idx < 3:
            continue
        prv = _candle_stats(df.iloc[idx - 1])
        cur = _candle_stats(df.iloc[idx])
        mid_prv = (prv["o"] + prv["c"]) / 2.0
        prior = _prior_trend_dir(df, idx - 1)
        if prv["body"] < avg_body * 0.7:
            continue
        if (
            prv["is_bull"] < 0
            and cur["is_bull"] > 0
            and cur["o"] <= prv["c"] * 1.002
            and cur["c"] > mid_prv
            and cur["c"] < prv["o"]
            and prior != "up"
        ):
            found_pierce = ("piercing", idx, 77.0)
            break
        if (
            prv["is_bull"] > 0
            and cur["is_bull"] < 0
            and cur["o"] >= prv["c"] * 0.998
            and cur["c"] < mid_prv
            and cur["c"] > prv["o"]
            and prior != "down"
        ):
            found_pierce = ("dark_cloud", idx, 26.0)
            break
    if found_pierce:
        kind, idx, sc = found_pierce
        sc = clamp_score(sc)
        st, lbl = classify_score(sc)
        bar_date = df.index[idx].strftime("%Y-%m-%d")
        is_p = kind == "piercing"
        results.append(
            TechniqueResult(
                id="candle_piercing_dark_cloud",
                name="관통형·먹구름형 (Piercing & Dark Cloud)",
                category=CATEGORY_NAME,
                category_key=CATEGORY_KEY,
                score=sc,
                status=st,
                signal_label=lbl,
                summary_easy=(
                    f"{bar_date}에 {'직전 음봉의 절반 이상을 힘차게 회복한 관통형(반등 신호)' if is_p else '직전 양봉의 절반 이하를 파고든 먹구름형(상승 제동)'}이 나왔어요!"
                ),
                up_condition=(
                    f"직전 음봉 시가({fmt_price(float(df['Open'].iloc[idx-1]))}) 위로 올라서면 반등세가 굳어져요."
                    if is_p
                    else f"먹구름 음봉 시가({fmt_price(float(df['Open'].iloc[idx]))}) 위로 회복해야 경고가 풀려요."
                ),
                down_condition=(
                    f"관통형 양봉 저가({fmt_price(float(df['Low'].iloc[idx]))}) 이탈 시 반등 시도가 꺾여요."
                    if is_p
                    else f"직전 양봉 시가({fmt_price(float(df['Open'].iloc[idx-1]))}) 아래로 깨지면 하락 전환 가능성이 커져요."
                ),
                metrics={"detected": True, "pattern": "관통형" if is_p else "먹구름형", "date": bar_date},
            )
        )
    else:
        results.append(
            _na_candle(
                "candle_piercing_dark_cloud",
                "관통형·먹구름형 (Piercing & Dark Cloud)",
                "최근 2개 봉에서는 직전 봉의 절반을 강하게 되돌리는 관통형·먹구름형이 감지되지 않았어요.",
                "음봉 뒤 시가 낮게 출발했다가 음봉 절반 이상 회복하는 양봉(관통형)이 나오면 75점+ 반등 신호!",
                "양봉 뒤 시가 높게 출발했다가 양봉 절반 아래로 밀리는 음봉(먹구름형)이 나오면 25점대 주의 신호!",
            )
        )

    return results
