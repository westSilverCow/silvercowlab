from datetime import date, timedelta
import time
from typing import List, Optional, Tuple

import FinanceDataReader as fdr
import pandas as pd

from app.config import DEFAULT_HISTORY_YEARS, LISTING_CACHE_TTL_SEC, OHLCV_CACHE_TTL_SEC
from app.data.cache import (
    get_cached_listing,
    get_cached_ohlcv_entry,
    set_cached_listing,
    set_cached_ohlcv,
)
from app.models.schemas import StockInfo, Timeframe


def _safe_float(val) -> Optional[float]:
    if val is None or pd.isna(val):
        return None
    try:
        return float(val)
    except (TypeError, ValueError):
        return None


def get_krx_listing(force_refresh: bool = False) -> List[StockInfo]:
    """Fetch KOSPI/KOSDAQ/KONEX stock listing sorted by market cap descending."""
    if not force_refresh:
        cached = get_cached_listing(LISTING_CACHE_TTL_SEC)
        if cached is not None:
            return [StockInfo(**item) for item in cached]

    df = fdr.StockListing("KRX")
    # Keep KOSPI & KOSDAQ (including KOSDAQ GLOBAL) listings; normalize market label and sort by Marcap
    df = df[df["Market"].isin(["KOSPI", "KOSDAQ", "KOSDAQ GLOBAL"])].copy()
    df["Market"] = df["Market"].replace({"KOSDAQ GLOBAL": "KOSDAQ"})
    df["Marcap"] = pd.to_numeric(df["Marcap"], errors="coerce").fillna(0)
    df = df.sort_values(by="Marcap", ascending=False)

    records = []
    for _, row in df.iterrows():
        records.append(
            {
                "code": str(row["Code"]).zfill(6),
                "name": str(row["Name"]),
                "market": str(row["Market"]),
                "close": _safe_float(row.get("Close")),
                "change_ratio": _safe_float(row.get("ChagesRatio")),
                "marcap": _safe_float(row.get("Marcap")),
            }
        )

    set_cached_listing(records)
    return [StockInfo(**item) for item in records]


def search_stocks(query: str, limit: int = 20) -> List[StockInfo]:
    """Search Korean stocks by partial name or exact/prefix ticker code."""
    q = query.strip().lower()
    listing = get_krx_listing()
    if not q:
        return listing[:limit]

    exact_matches = []
    prefix_matches = []
    contains_matches = []

    for item in listing:
        code_l = item.code.lower()
        name_l = item.name.lower()
        if q == code_l or q == name_l:
            exact_matches.append(item)
        elif code_l.startswith(q) or name_l.startswith(q):
            prefix_matches.append(item)
        elif q in code_l or q in name_l:
            contains_matches.append(item)

    merged = exact_matches + prefix_matches + contains_matches
    return merged[:limit]


def get_stock_info(ticker: str) -> Optional[StockInfo]:
    code = ticker.strip().zfill(6)
    for item in get_krx_listing():
        if item.code == code:
            return item
    return None


def _records_to_df(records: list[dict]) -> pd.DataFrame:
    df = pd.DataFrame(records)
    df["Date"] = pd.to_datetime(df["time"])
    df = df.set_index("Date")[["open", "high", "low", "close", "volume"]]
    df.columns = ["Open", "High", "Low", "Close", "Volume"]
    return df


def _df_to_records(df: pd.DataFrame) -> list[dict]:
    return [
        {
            "time": idx.strftime("%Y-%m-%d"),
            "open": float(row["Open"]),
            "high": float(row["High"]),
            "low": float(row["Low"]),
            "close": float(row["Close"]),
            "volume": float(row["Volume"]),
        }
        for idx, row in df.iterrows()
    ]


def _normalize_raw_ohlcv(raw: pd.DataFrame) -> pd.DataFrame:
    df = raw[["Open", "High", "Low", "Close", "Volume"]].copy()
    df = df.dropna(subset=["Close"])
    df = df[df["Close"] > 0]
    df.index = pd.to_datetime(df.index)
    return df.sort_index()


def _merge_incremental_records(
    cached_records: list[dict], tail_records: list[dict]
) -> Optional[list[dict]]:
    """Merge recent tail bars into cached OHLCV, returning None if split/adjustment mismatch detected."""
    cached_map = {r["time"]: r for r in cached_records}
    for tr in tail_records:
        old = cached_map.get(tr["time"])
        if old is not None and old["close"] > 0:
            diff_ratio = abs(tr["close"] - old["close"]) / old["close"]
            if diff_ratio > 0.05:
                return None

    merged = dict(cached_map)
    for tr in tail_records:
        merged[tr["time"]] = tr
    ordered_times = sorted(merged.keys())
    return [merged[t] for t in ordered_times]


def fetch_daily_ohlcv(
    ticker: str,
    years: int = DEFAULT_HISTORY_YEARS,
    force_refresh: bool = False,
) -> Tuple[pd.DataFrame, bool]:
    """Fetch daily OHLCV with TTL cache and fast incremental 5-day tail updates."""
    start_date = (date.today() - timedelta(days=365 * years)).isoformat()
    entry = None if force_refresh else get_cached_ohlcv_entry(ticker, start_date)

    if entry is not None:
        updated_at, cached_records = entry
        start_ts = pd.Timestamp(start_date)
        if time.time() - updated_at <= OHLCV_CACHE_TTL_SEC:
            df_cached = _records_to_df(cached_records)
            return df_cached.loc[df_cached.index >= start_ts], True

        # Incremental update: fetch only last ~5 days from last cached date
        try:
            last_dt = date.fromisoformat(cached_records[-1]["time"])
            overlap_start = (last_dt - timedelta(days=5)).isoformat()
            tail_raw = fdr.DataReader(ticker, overlap_start)
            if tail_raw is not None and not tail_raw.empty:
                tail_df = _normalize_raw_ohlcv(tail_raw)
                tail_records = _df_to_records(tail_df)
                merged = _merge_incremental_records(cached_records, tail_records)
                if merged is not None:
                    set_cached_ohlcv(ticker, start_date, merged)
                    df_merged = _records_to_df(merged)
                    return df_merged.loc[df_merged.index >= start_ts], False
            else:
                # Re-touch timestamp so empty off-hour queries don't keep refetching
                set_cached_ohlcv(ticker, start_date, cached_records)
                df_cached = _records_to_df(cached_records)
                return df_cached.loc[df_cached.index >= start_ts], True
        except Exception:
            # Fall back to cached data on transient incremental failure if split didn't force refetch
            if cached_records:
                df_cached = _records_to_df(cached_records)
                return df_cached.loc[df_cached.index >= start_ts], True

    raw = fdr.DataReader(ticker, start_date)
    if raw is None or raw.empty:
        raise ValueError(f"No OHLCV data returned for ticker '{ticker}'.")

    df = _normalize_raw_ohlcv(raw)
    records = _df_to_records(df)
    set_cached_ohlcv(ticker, start_date, records)
    return df, False


def resample_ohlcv(df_daily: pd.DataFrame, timeframe: Timeframe) -> pd.DataFrame:
    """Resample daily OHLCV into Daily (D), Weekly (W-FRI), or Monthly (ME).

    Preserves the actual last trading date of each bucket as the index so partial
    weeks/months do not show a future Friday or month-end calendar date.
    """
    if timeframe == "D":
        return df_daily.copy()

    rule = "W-FRI" if timeframe == "W" else "ME"
    tmp = df_daily.copy()
    tmp["_trade_date"] = tmp.index
    resampled = (
        tmp.resample(rule)
        .agg(
            {
                "_trade_date": "last",
                "Open": "first",
                "High": "max",
                "Low": "min",
                "Close": "last",
                "Volume": "sum",
            }
        )
        .dropna(subset=["Close"])
    )
    resampled = resampled.set_index("_trade_date")
    resampled.index.name = "Date"
    return resampled


def fetch_market_index(market: str = "KOSPI", years: int = DEFAULT_HISTORY_YEARS) -> pd.DataFrame:
    """Fetch KOSPI (KS11) or KOSDAQ (KQ11) index daily OHLCV."""
    symbol = "KQ11" if market.upper() == "KOSDAQ" else "KS11"
    df, _ = fetch_daily_ohlcv(symbol, years=years)
    return df
