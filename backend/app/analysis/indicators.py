import numpy as np
import pandas as pd


def clamp_score(value: float) -> float:
    """Clamp numeric score cleanly into [0.0, 100.0] rounded to 1 decimal."""
    if np.isnan(value) or np.isinf(value):
        return 50.0
    return round(float(max(0.0, min(100.0, value))), 1)


def sma(series: pd.Series, period: int) -> pd.Series:
    return series.rolling(window=period, min_periods=1).mean()


def ema(series: pd.Series, period: int) -> pd.Series:
    return series.ewm(span=period, adjust=False).mean()


def true_range(df: pd.DataFrame) -> pd.Series:
    prev_close = df["Close"].shift(1)
    tr1 = df["High"] - df["Low"]
    tr2 = (df["High"] - prev_close).abs()
    tr3 = (df["Low"] - prev_close).abs()
    return pd.concat([tr1, tr2, tr3], axis=1).max(axis=1)


def atr(df: pd.DataFrame, period: int = 14) -> pd.Series:
    tr = true_range(df)
    return tr.ewm(alpha=1.0 / period, adjust=False).mean()


def rsi(series: pd.Series, period: int = 14) -> pd.Series:
    delta = series.diff()
    gain = delta.clip(lower=0.0)
    loss = (-delta).clip(lower=0.0)
    avg_gain = gain.ewm(alpha=1.0 / period, adjust=False).mean()
    avg_loss = loss.ewm(alpha=1.0 / period, adjust=False).mean()
    rs = avg_gain / avg_loss.replace(0.0, np.nan)
    out = 100.0 - (100.0 / (1.0 + rs))
    return out.fillna(50.0)


def macd(
    series: pd.Series, fast: int = 12, slow: int = 26, signal: int = 9
) -> tuple[pd.Series, pd.Series, pd.Series]:
    macd_line = ema(series, fast) - ema(series, slow)
    signal_line = ema(macd_line, signal)
    hist = macd_line - signal_line
    return macd_line, signal_line, hist


def ichimoku(df: pd.DataFrame) -> dict[str, pd.Series]:
    high9 = df["High"].rolling(9, min_periods=1).max()
    low9 = df["Low"].rolling(9, min_periods=1).min()
    tenkan = (high9 + low9) / 2.0

    high26 = df["High"].rolling(26, min_periods=1).max()
    low26 = df["Low"].rolling(26, min_periods=1).min()
    kijun = (high26 + low26) / 2.0

    # Current-bar cloud (Senkou Span A/B shifted forward 26 bars when plotted,
    # so the cloud acting at bar t was computed 26 bars ago)
    span_a_raw = (tenkan + kijun) / 2.0
    high52 = df["High"].rolling(52, min_periods=1).max()
    low52 = df["Low"].rolling(52, min_periods=1).min()
    span_b_raw = (high52 + low52) / 2.0

    span_a_at_t = span_a_raw.shift(26).bfill()
    span_b_at_t = span_b_raw.shift(26).bfill()
    # Chikou span comparison: today's close vs close 26 bars ago
    close_26_ago = df["Close"].shift(26).bfill()

    return {
        "tenkan": tenkan,
        "kijun": kijun,
        "span_a": span_a_at_t,
        "span_b": span_b_at_t,
        "close_26_ago": close_26_ago,
    }


def adx_dmi(
    df: pd.DataFrame, period: int = 14
) -> tuple[pd.Series, pd.Series, pd.Series]:
    up_move = df["High"].diff()
    down_move = -df["Low"].diff()

    plus_dm = np.where((up_move > down_move) & (up_move > 0), up_move, 0.0)
    minus_dm = np.where((down_move > up_move) & (down_move > 0), down_move, 0.0)

    atr_val = atr(df, period).replace(0.0, np.nan)
    plus_di = 100.0 * pd.Series(plus_dm, index=df.index).ewm(alpha=1.0 / period, adjust=False).mean() / atr_val
    minus_di = 100.0 * pd.Series(minus_dm, index=df.index).ewm(alpha=1.0 / period, adjust=False).mean() / atr_val

    di_sum = (plus_di + minus_di).replace(0.0, np.nan)
    dx = 100.0 * (plus_di - minus_di).abs() / di_sum
    adx = dx.ewm(alpha=1.0 / period, adjust=False).mean()
    return adx.fillna(20.0), plus_di.fillna(20.0), minus_di.fillna(20.0)


def parabolic_sar(
    df: pd.DataFrame, af_start: float = 0.02, af_step: float = 0.02, af_max: float = 0.20
) -> tuple[pd.Series, pd.Series]:
    """Return (sar_series, is_uptrend_bool_series)."""
    highs = df["High"].to_numpy(dtype=float)
    lows = df["Low"].to_numpy(dtype=float)
    n = len(df)
    if n == 0:
        return pd.Series(dtype=float), pd.Series(dtype=bool)

    sar = np.zeros(n, dtype=float)
    uptrend = np.ones(n, dtype=bool)
    af = af_start
    ep = highs[0]
    sar[0] = lows[0]

    for i in range(1, n):
        prev_sar = sar[i - 1]
        if uptrend[i - 1]:
            cur_sar = prev_sar + af * (ep - prev_sar)
            cur_sar = min(cur_sar, lows[i - 1])
            if i >= 2:
                cur_sar = min(cur_sar, lows[i - 2])

            if lows[i] < cur_sar:
                uptrend[i] = False
                cur_sar = ep
                ep = lows[i]
                af = af_start
            else:
                uptrend[i] = True
                if highs[i] > ep:
                    ep = highs[i]
                    af = min(af + af_step, af_max)
        else:
            cur_sar = prev_sar + af * (ep - prev_sar)
            cur_sar = max(cur_sar, highs[i - 1])
            if i >= 2:
                cur_sar = max(cur_sar, highs[i - 2])

            if highs[i] > cur_sar:
                uptrend[i] = True
                cur_sar = ep
                ep = highs[i]
                af = af_start
            else:
                uptrend[i] = False
                if lows[i] < ep:
                    ep = lows[i]
                    af = min(af + af_step, af_max)

        sar[i] = cur_sar

    return pd.Series(sar, index=df.index), pd.Series(uptrend, index=df.index)


def supertrend(
    df: pd.DataFrame, period: int = 10, multiplier: float = 3.0
) -> tuple[pd.Series, pd.Series]:
    """Return (supertrend_line, is_uptrend_bool_series)."""
    hl2 = (df["High"] + df["Low"]) / 2.0
    atr_s = atr(df, period).fillna(0.0)
    upper_basic = (hl2 + multiplier * atr_s).to_numpy(dtype=float)
    lower_basic = (hl2 - multiplier * atr_s).to_numpy(dtype=float)
    close = df["Close"].to_numpy(dtype=float)

    n = len(df)
    upper = upper_basic.copy()
    lower = lower_basic.copy()
    st = np.zeros(n, dtype=float)
    uptrend = np.ones(n, dtype=bool)

    for i in range(1, n):
        if lower_basic[i] > lower[i - 1] or close[i - 1] < lower[i - 1]:
            lower[i] = lower_basic[i]
        else:
            lower[i] = lower[i - 1]

        if upper_basic[i] < upper[i - 1] or close[i - 1] > upper[i - 1]:
            upper[i] = upper_basic[i]
        else:
            upper[i] = upper[i - 1]

        if uptrend[i - 1]:
            if close[i] < lower[i]:
                uptrend[i] = False
                st[i] = upper[i]
            else:
                uptrend[i] = True
                st[i] = lower[i]
        else:
            if close[i] > upper[i]:
                uptrend[i] = True
                st[i] = lower[i]
            else:
                uptrend[i] = False
                st[i] = upper[i]

    if n > 0:
        st[0] = lower[0]

    return pd.Series(st, index=df.index), pd.Series(uptrend, index=df.index)


def aroon(df: pd.DataFrame, period: int = 25) -> tuple[pd.Series, pd.Series]:
    up_vals = df["High"].rolling(period + 1, min_periods=2).apply(
        lambda x: 100.0 * int(np.argmax(x)) / max(1, len(x) - 1), raw=True
    )
    down_vals = df["Low"].rolling(period + 1, min_periods=2).apply(
        lambda x: 100.0 * int(np.argmin(x)) / max(1, len(x) - 1), raw=True
    )
    return up_vals.fillna(50.0), down_vals.fillna(50.0)


def stochastic(
    df: pd.DataFrame, k_period: int = 14, smooth_k: int = 3, d_period: int = 3
) -> tuple[pd.Series, pd.Series]:
    low_min = df["Low"].rolling(k_period, min_periods=1).min()
    high_max = df["High"].rolling(k_period, min_periods=1).max()
    denom = (high_max - low_min).replace(0.0, np.nan)
    raw_k = 100.0 * (df["Close"] - low_min) / denom
    k = raw_k.rolling(smooth_k, min_periods=1).mean().fillna(50.0)
    d = k.rolling(d_period, min_periods=1).mean().fillna(50.0)
    return k, d


def cci(df: pd.DataFrame, period: int = 20) -> pd.Series:
    tp = (df["High"] + df["Low"] + df["Close"]) / 3.0
    tp_sma = tp.rolling(period, min_periods=1).mean()
    mad = tp.rolling(period, min_periods=1).apply(
        lambda x: float(np.mean(np.abs(x - np.mean(x)))), raw=True
    )
    out = (tp - tp_sma) / (0.015 * mad.replace(0.0, np.nan))
    return out.fillna(0.0)


def williams_r(df: pd.DataFrame, period: int = 14) -> pd.Series:
    high_max = df["High"].rolling(period, min_periods=1).max()
    low_min = df["Low"].rolling(period, min_periods=1).min()
    denom = (high_max - low_min).replace(0.0, np.nan)
    out = -100.0 * (high_max - df["Close"]) / denom
    return out.fillna(-50.0)


def roc(series: pd.Series, period: int = 12) -> pd.Series:
    prev = series.shift(period).replace(0.0, np.nan)
    return (100.0 * (series - prev) / prev).fillna(0.0)


def bollinger_bands(
    series: pd.Series, period: int = 20, num_std: float = 2.0
) -> tuple[pd.Series, pd.Series, pd.Series]:
    mid = sma(series, period)
    std = series.rolling(period, min_periods=max(1, period // 2)).std(ddof=0).fillna(0.0)
    upper = mid + num_std * std
    lower = mid - num_std * std
    return upper, mid, lower


def keltner_channels(
    df: pd.DataFrame, ema_period: int = 20, atr_period: int = 20, multiplier: float = 1.5
) -> tuple[pd.Series, pd.Series, pd.Series]:
    mid = ema(df["Close"], ema_period)
    atr_s = atr(df, atr_period)
    upper = mid + multiplier * atr_s
    lower = mid - multiplier * atr_s
    return upper, mid, lower


def obv(df: pd.DataFrame) -> pd.Series:
    direction = np.sign(df["Close"].diff().fillna(0.0))
    return (direction * df["Volume"]).cumsum()


def rolling_vwap(df: pd.DataFrame, period: int = 20) -> pd.Series:
    tp = (df["High"] + df["Low"] + df["Close"]) / 3.0
    pv = tp * df["Volume"]
    vol_sum = df["Volume"].rolling(period, min_periods=1).sum().replace(0.0, np.nan)
    return (pv.rolling(period, min_periods=1).sum() / vol_sum).fillna(df["Close"])


def mfi(df: pd.DataFrame, period: int = 14) -> pd.Series:
    tp = (df["High"] + df["Low"] + df["Close"]) / 3.0
    mf = tp * df["Volume"]
    tp_diff = tp.diff().fillna(0.0)
    pos_mf = np.where(tp_diff > 0, mf, 0.0)
    neg_mf = np.where(tp_diff < 0, mf, 0.0)
    pos_sum = pd.Series(pos_mf, index=df.index).rolling(period, min_periods=1).sum()
    neg_sum = pd.Series(neg_mf, index=df.index).rolling(period, min_periods=1).sum()
    ratio = pos_sum / neg_sum.replace(0.0, np.nan)
    out = 100.0 - (100.0 / (1.0 + ratio))
    return out.fillna(50.0)
