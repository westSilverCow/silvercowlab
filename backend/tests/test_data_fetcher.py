from datetime import datetime
from zoneinfo import ZoneInfo
import pandas as pd

from app.analysis.scheduler import _compute_next_batch_run
from app.data.cache import get_visitor_stats, record_visit_and_get_stats
from app.data.fetcher import _merge_incremental_records, resample_ohlcv
from app.main import health_check


def _sample_daily_df() -> pd.DataFrame:
    dates = pd.date_range("2026-01-05", periods=10, freq="B")
    return pd.DataFrame(
        {
            "Open": [100 + i for i in range(10)],
            "High": [105 + i for i in range(10)],
            "Low": [95 + i for i in range(10)],
            "Close": [102 + i for i in range(10)],
            "Volume": [1000 * (i + 1) for i in range(10)],
        },
        index=dates,
    )


def test_resample_weekly_and_monthly():
    df = _sample_daily_df()

    weekly = resample_ohlcv(df, "W")
    assert len(weekly) == 2
    assert weekly.index[0].strftime("%Y-%m-%d") == "2026-01-09"
    assert weekly.index[1].strftime("%Y-%m-%d") == "2026-01-16"
    assert weekly.iloc[0]["Open"] == 100
    assert weekly.iloc[0]["High"] == 109
    assert weekly.iloc[0]["Low"] == 95
    assert weekly.iloc[0]["Close"] == 106
    assert weekly.iloc[0]["Volume"] == 15000

    monthly = resample_ohlcv(df, "M")
    assert len(monthly) == 1
    assert monthly.index[0].strftime("%Y-%m-%d") == "2026-01-16"
    assert monthly.iloc[0]["Open"] == 100
    assert monthly.iloc[0]["High"] == 114
    assert monthly.iloc[0]["Low"] == 95
    assert monthly.iloc[0]["Close"] == 111
    assert monthly.iloc[0]["Volume"] == 55000


def test_health_handler():
    res = health_check()
    assert res["status"] == "ok"
    assert res["service"] == "stockchart-analyzer"


def test_incremental_ohlcv_merge_and_split_guard():
    cached = [
        {"time": "2026-12-01", "open": 100.0, "high": 102.0, "low": 99.0, "close": 100.0, "volume": 1000.0},
        {"time": "2026-12-02", "open": 100.0, "high": 104.0, "low": 99.0, "close": 103.0, "volume": 1200.0},
    ]
    tail = [
        {"time": "2026-12-02", "open": 100.0, "high": 104.0, "low": 99.0, "close": 103.0, "volume": 1200.0},
        {"time": "2026-12-03", "open": 103.0, "high": 106.0, "low": 102.0, "close": 105.0, "volume": 1500.0},
    ]
    merged = _merge_incremental_records(cached, tail)
    assert merged is not None
    assert len(merged) == 3
    assert merged[-1]["time"] == "2026-12-03"

    # Price jump > 5% on overlapping bar triggers full-refetch None
    split_tail = [
        {"time": "2026-12-02", "open": 50.0, "high": 52.0, "low": 49.0, "close": 51.5, "volume": 2400.0},
    ]
    assert _merge_incremental_records(cached, split_tail) is None


def test_compute_next_batch_run_skips_weekends():
    kst = ZoneInfo("Asia/Seoul")
    # Friday 17:00 KST -> skips Sat/Sun and schedules Monday 16:15 KST
    fri_evening = datetime(2026, 12, 4, 17, 0, tzinfo=kst)
    nxt = _compute_next_batch_run(fri_evening)
    assert nxt.weekday() == 0
    assert nxt.hour == 16 and nxt.minute == 15

    # Weekday 10:00 KST -> schedules same day 16:15 KST
    thu_morning = datetime(2026, 12, 3, 10, 0, tzinfo=kst)
    nxt2 = _compute_next_batch_run(thu_morning)
    assert nxt2.date() == thu_morning.date()
    assert nxt2.hour == 16 and nxt2.minute == 15


def test_visitor_counter_unique_and_pageview(tmp_path, monkeypatch):
    monkeypatch.setattr("app.data.cache.DB_PATH", tmp_path / "test_visitors.db")
    st1 = record_visit_and_get_stats("user_hash_1")
    assert st1["today_visitors"] >= 1
    assert st1["today_pageviews"] >= 1
    # Same visitor reloads -> pageview increases, unique visitor stays same
    st2 = record_visit_and_get_stats("user_hash_1")
    assert st2["today_visitors"] == st1["today_visitors"]
    assert st2["today_pageviews"] == st1["today_pageviews"] + 1
    assert len(get_visitor_stats()["recent_7_days"]) == 7
