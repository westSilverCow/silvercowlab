from contextlib import contextmanager
from datetime import datetime, timedelta
import json
from pathlib import Path
import shutil
import sqlite3
import threading
import time
from typing import Any, Optional
from zoneinfo import ZoneInfo

from app.config import DB_PATH

_DB_INIT_LOCK = threading.Lock()
_DB_INITIALIZED = False


def _remove_corrupted_db_files() -> None:
    """Delete DB and WAL/SHM sidecar files if SQLite reports file corruption."""
    for suffix in ("", "-wal", "-shm"):
        p = Path(f"{DB_PATH}{suffix}")
        try:
            if p.exists():
                p.unlink()
        except OSError:
            pass


def _create_schema() -> None:
    with sqlite3.connect(DB_PATH, timeout=30.0) as conn:
        conn.execute("PRAGMA busy_timeout=30000;")
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS stock_listing_cache (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                updated_at REAL NOT NULL,
                payload TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS ohlcv_cache (
                ticker TEXT NOT NULL,
                start_date TEXT NOT NULL,
                updated_at REAL NOT NULL,
                payload TEXT NOT NULL,
                PRIMARY KEY (ticker, start_date)
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS market_scan_cache (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                updated_at REAL NOT NULL,
                universe_count INTEGER NOT NULL,
                payload TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS market_scan_by_market (
                market TEXT PRIMARY KEY,
                updated_at REAL NOT NULL,
                universe_count INTEGER NOT NULL,
                payload TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS analysis_result_cache (
                cache_key TEXT PRIMARY KEY,
                latest_bar_date TEXT NOT NULL,
                updated_at REAL NOT NULL,
                payload TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS batch_meta_cache (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                updated_at REAL NOT NULL,
                payload TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS visitor_daily (
                date_str TEXT NOT NULL,
                visitor_hash TEXT NOT NULL,
                PRIMARY KEY (date_str, visitor_hash)
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS visitor_counters (
                date_str TEXT PRIMARY KEY,
                pageviews INTEGER NOT NULL DEFAULT 0
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS contact_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                created_at TEXT NOT NULL,
                name TEXT NOT NULL,
                email TEXT NOT NULL,
                subject TEXT NOT NULL,
                message TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS fundamentals_cache (
                ticker TEXT PRIMARY KEY,
                updated_at REAL NOT NULL,
                payload TEXT NOT NULL
            )
            """
        )
        conn.commit()


def init_db(force: bool = False) -> None:
    """Initialize SQLite cache tables once per process, auto-recovering corrupted DB files."""
    global _DB_INITIALIZED
    if _DB_INITIALIZED and not force:
        return
    with _DB_INIT_LOCK:
        if _DB_INITIALIZED and not force:
            return
        try:
            _create_schema()
        except sqlite3.DatabaseError as exc:
            print(f"[WARN] Corrupted SQLite cache detected ({exc}); resetting {DB_PATH}")
            _remove_corrupted_db_files()
            _create_schema()
        _DB_INITIALIZED = True


def checkpoint_db() -> None:
    """Flush WAL contents into the main SQLite file before CI cache archival."""
    try:
        init_db()
        with sqlite3.connect(DB_PATH, timeout=30.0) as conn:
            conn.execute("PRAGMA busy_timeout=30000;")
            conn.execute("PRAGMA wal_checkpoint(TRUNCATE);")
            conn.commit()
    except sqlite3.DatabaseError:
        _remove_corrupted_db_files()


def prune_and_compact_db(
    max_analysis_age_sec: int = 7 * 86400,
    vacuum_min_mb: float = 250.0,
    force_vacuum: bool = False,
) -> dict[str, Any]:
    """Deduplicate ohlcv_cache to 1 row/ticker, prune stale analysis cache, and optionally VACUUM."""
    init_db()
    db_path = Path(DB_PATH)
    size_before_bytes = db_path.stat().st_size if db_path.exists() else 0
    size_before_mb = size_before_bytes / (1024 * 1024)
    ohlcv_deleted = 0
    analysis_deleted = 0
    vacuumed = False

    try:
        with sqlite3.connect(db_path, timeout=60.0) as conn:
            conn.execute("PRAGMA busy_timeout=60000;")
            cur = conn.execute(
                """
                DELETE FROM ohlcv_cache
                WHERE rowid NOT IN (
                    SELECT r FROM (
                        SELECT
                            rowid AS r,
                            ROW_NUMBER() OVER (
                                PARTITION BY ticker
                                ORDER BY updated_at DESC, start_date ASC, rowid DESC
                            ) AS rn
                        FROM ohlcv_cache
                    )
                    WHERE rn = 1
                )
                """
            )
            ohlcv_deleted = max(0, int(cur.rowcount or 0))

            cutoff = time.time() - max_analysis_age_sec
            cur2 = conn.execute(
                "DELETE FROM analysis_result_cache WHERE updated_at < ?",
                (cutoff,),
            )
            analysis_deleted = max(0, int(cur2.rowcount or 0))
            conn.commit()
            conn.execute("PRAGMA wal_checkpoint(TRUNCATE);")

            should_vacuum = (
                force_vacuum
                or ohlcv_deleted > 0
                or analysis_deleted > 0
                or size_before_mb >= vacuum_min_mb
            )
            if should_vacuum and db_path.exists():
                cur_size = db_path.stat().st_size
                free_bytes = shutil.disk_usage(db_path.parent).free
                # SQLite VACUUM temporarily needs ~1x DB size for the rebuilt copy.
                if free_bytes > int(cur_size * 1.35) + 512 * 1024 * 1024:
                    conn.execute("VACUUM;")
                    conn.execute("PRAGMA wal_checkpoint(TRUNCATE);")
                    vacuumed = True
                else:
                    print(
                        f"[WARN] Skipping VACUUM due to low disk space "
                        f"(free={free_bytes / (1024 * 1024):.0f}MB, db={cur_size / (1024 * 1024):.0f}MB)",
                        flush=True,
                    )
    except (sqlite3.DatabaseError, OSError) as exc:
        print(f"[WARN] prune_and_compact_db encountered an error: {exc}", flush=True)

    size_after_bytes = db_path.stat().st_size if db_path.exists() else 0
    return {
        "ohlcv_deleted": ohlcv_deleted,
        "analysis_deleted": analysis_deleted,
        "vacuumed": vacuumed,
        "size_before_mb": size_before_mb,
        "size_after_mb": size_after_bytes / (1024 * 1024),
    }


@contextmanager
def get_conn():
    init_db()
    conn = sqlite3.connect(DB_PATH, timeout=30.0)
    conn.execute("PRAGMA busy_timeout=30000;")
    try:
        yield conn
    finally:
        conn.close()


def get_cached_listing(ttl_sec: int) -> Optional[list[dict[str, Any]]]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT updated_at, payload FROM stock_listing_cache WHERE id = 1"
        ).fetchone()
        if not row:
            return None
        updated_at, payload = row
        if time.time() - updated_at > ttl_sec:
            return None
        return json.loads(payload)


def set_cached_listing(records: list[dict[str, Any]]) -> None:
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO stock_listing_cache (id, updated_at, payload)
            VALUES (1, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                updated_at = excluded.updated_at,
                payload = excluded.payload
            """,
            (time.time(), json.dumps(records, ensure_ascii=False)),
        )
        conn.commit()


def get_cached_ohlcv_entry(
    ticker: str, start_date: str
) -> Optional[tuple[float, list[dict[str, Any]]]]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT updated_at, payload FROM ohlcv_cache WHERE ticker = ? AND start_date = ?",
            (ticker, start_date),
        ).fetchone()
        if not row:
            # Reuse an earlier/nearby cached range (e.g., 10Y cache for 2Y scan or previous day's run)
            fallback = conn.execute(
                """
                SELECT start_date, updated_at, payload
                FROM ohlcv_cache
                WHERE ticker = ?
                ORDER BY start_date ASC
                LIMIT 1
                """,
                (ticker,),
            ).fetchone()
            if fallback:
                fb_start, fb_updated, fb_payload = fallback
                try:
                    days_newer = (
                        datetime.strptime(fb_start, "%Y-%m-%d").date()
                        - datetime.strptime(start_date, "%Y-%m-%d").date()
                    ).days
                except ValueError:
                    days_newer = 9999
                if days_newer <= 45:
                    row = (fb_updated, fb_payload)
        if not row:
            return None
        updated_at, payload = row
        records = json.loads(payload)
        if not records:
            return None
        return float(updated_at), records


def get_cached_ohlcv(
    ticker: str, start_date: str, ttl_sec: int
) -> Optional[list[dict[str, Any]]]:
    entry = get_cached_ohlcv_entry(ticker, start_date)
    if not entry:
        return None
    updated_at, records = entry
    if time.time() - updated_at > ttl_sec:
        return None
    return records


def set_cached_ohlcv(
    ticker: str, start_date: str, records: list[dict[str, Any]]
) -> None:
    """Store at most one OHLCV history row per ticker to prevent daily start_date row bloat."""
    effective_start = start_date
    if records:
        first_bar = str(records[0].get("time") or "")
        if len(first_bar) == 10 and first_bar < effective_start:
            effective_start = first_bar
    payload = json.dumps(records, separators=(",", ":"))
    with get_conn() as conn:
        conn.execute(
            "DELETE FROM ohlcv_cache WHERE ticker = ? AND start_date != ?",
            (ticker, effective_start),
        )
        conn.execute(
            """
            INSERT INTO ohlcv_cache (ticker, start_date, updated_at, payload)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(ticker, start_date) DO UPDATE SET
                updated_at = excluded.updated_at,
                payload = excluded.payload
            """,
            (ticker, effective_start, time.time(), payload),
        )
        conn.commit()


def get_market_scan_cache() -> Optional[dict[str, Any]]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT updated_at, universe_count, payload FROM market_scan_cache WHERE id = 1"
        ).fetchone()
        if not row:
            return None
        updated_at, universe_count, payload = row
        data = json.loads(payload)
        data["updated_at_ts"] = updated_at
        data["universe_count"] = universe_count
        return data


def set_market_scan_cache(universe_count: int, payload: dict[str, Any]) -> None:
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO market_scan_cache (id, updated_at, universe_count, payload)
            VALUES (1, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                updated_at = excluded.updated_at,
                universe_count = excluded.universe_count,
                payload = excluded.payload
            """,
            (time.time(), universe_count, json.dumps(payload, ensure_ascii=False)),
        )
        conn.commit()


def get_market_cache_for_exchange(market: str) -> Optional[dict[str, Any]]:
    key = market.strip().upper()
    with get_conn() as conn:
        row = conn.execute(
            "SELECT updated_at, universe_count, payload FROM market_scan_by_market WHERE market = ?",
            (key,),
        ).fetchone()
        if not row:
            return None
        updated_at, universe_count, payload = row
        data = json.loads(payload)
        data["updated_at_ts"] = updated_at
        data["universe_count"] = universe_count
        return data


def set_market_cache_for_exchange(
    market: str, universe_count: int, payload: dict[str, Any]
) -> None:
    key = market.strip().upper()
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO market_scan_by_market (market, updated_at, universe_count, payload)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(market) DO UPDATE SET
                updated_at = excluded.updated_at,
                universe_count = excluded.universe_count,
                payload = excluded.payload
            """,
            (key, time.time(), universe_count, json.dumps(payload, ensure_ascii=False)),
        )
        conn.commit()


def get_cached_analysis_result(
    cache_key: str, latest_bar_date: str, ttl_sec: int
) -> Optional[dict[str, Any]]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT latest_bar_date, updated_at, payload FROM analysis_result_cache WHERE cache_key = ?",
            (cache_key,),
        ).fetchone()
        if not row:
            return None
        saved_bar_date, updated_at, payload = row
        if saved_bar_date != latest_bar_date:
            return None
        if time.time() - updated_at > ttl_sec:
            return None
        return json.loads(payload)


def set_cached_analysis_result(
    cache_key: str, latest_bar_date: str, payload: dict[str, Any]
) -> None:
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO analysis_result_cache (cache_key, latest_bar_date, updated_at, payload)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(cache_key) DO UPDATE SET
                latest_bar_date = excluded.latest_bar_date,
                updated_at = excluded.updated_at,
                payload = excluded.payload
            """,
            (cache_key, latest_bar_date, time.time(), json.dumps(payload, ensure_ascii=False)),
        )
        conn.commit()


def get_auto_batch_meta() -> Optional[dict[str, Any]]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT updated_at, payload FROM batch_meta_cache WHERE id = 1"
        ).fetchone()
        if not row:
            return None
        updated_at, payload = row
        data = json.loads(payload)
        data["updated_at_ts"] = float(updated_at)
        return data


def set_auto_batch_meta(payload: dict[str, Any]) -> None:
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO batch_meta_cache (id, updated_at, payload)
            VALUES (1, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                updated_at = excluded.updated_at,
                payload = excluded.payload
            """,
            (time.time(), json.dumps(payload, ensure_ascii=False)),
        )
        conn.commit()


def _kst_today_str() -> str:
    return datetime.now(ZoneInfo("Asia/Seoul")).strftime("%Y-%m-%d")


def record_visit_and_get_stats(visitor_hash: str) -> dict[str, Any]:
    today_str = _kst_today_str()
    with get_conn() as conn:
        conn.execute(
            "INSERT OR IGNORE INTO visitor_daily (date_str, visitor_hash) VALUES (?, ?)",
            (today_str, visitor_hash),
        )
        conn.execute(
            """
            INSERT INTO visitor_counters (date_str, pageviews)
            VALUES (?, 1)
            ON CONFLICT(date_str) DO UPDATE SET pageviews = pageviews + 1
            """,
            (today_str,),
        )
        conn.commit()
    return get_visitor_stats()


def get_visitor_stats() -> dict[str, Any]:
    now_kst = datetime.now(ZoneInfo("Asia/Seoul"))
    today_str = now_kst.strftime("%Y-%m-%d")
    with get_conn() as conn:
        today_v = int(
            conn.execute(
                "SELECT COUNT(*) FROM visitor_daily WHERE date_str = ?",
                (today_str,),
            ).fetchone()[0]
        )
        total_v = int(
            conn.execute("SELECT COUNT(*) FROM visitor_daily").fetchone()[0]
        )
        row_pv = conn.execute(
            "SELECT pageviews FROM visitor_counters WHERE date_str = ?",
            (today_str,),
        ).fetchone()
        today_pv = int(row_pv[0]) if row_pv else 0
        total_pv_row = conn.execute(
            "SELECT COALESCE(SUM(pageviews), 0) FROM visitor_counters"
        ).fetchone()
        total_pv = int(total_pv_row[0]) if total_pv_row else 0

        recent_days = []
        for d in range(6, -1, -1):
            ds = (now_kst - timedelta(days=d)).strftime("%Y-%m-%d")
            cnt = int(
                conn.execute(
                    "SELECT COUNT(*) FROM visitor_daily WHERE date_str = ?",
                    (ds,),
                ).fetchone()[0]
            )
            recent_days.append({"date": ds, "visitors": cnt})

    return {
        "today_visitors": today_v,
        "total_visitors": total_v,
        "today_pageviews": today_pv,
        "total_pageviews": total_pv,
        "recent_7_days": recent_days,
    }


def save_contact_message(
    name: str, email: str, subject: str, message: str
) -> int:
    created = datetime.now(ZoneInfo("Asia/Seoul")).strftime("%Y-%m-%d %H:%M:%S")
    with get_conn() as conn:
        cur = conn.execute(
            """
            INSERT INTO contact_messages (created_at, name, email, subject, message)
            VALUES (?, ?, ?, ?, ?)
            """,
            (created, name.strip(), email.strip(), subject.strip(), message.strip()),
        )
        conn.commit()
        return int(cur.lastrowid or 0)


def get_cached_fundamentals(
    ticker: str, ttl_sec: int, allow_stale: bool = False
) -> Optional[dict[str, Any]]:
    with get_conn() as conn:
        row = conn.execute(
            "SELECT updated_at, payload FROM fundamentals_cache WHERE ticker = ?",
            (ticker,),
        ).fetchone()
        if not row:
            return None
        updated_at, payload = row
        if not allow_stale and time.time() - updated_at > ttl_sec:
            return None
        return json.loads(payload)


def set_cached_fundamentals(ticker: str, payload: dict[str, Any]) -> None:
    with get_conn() as conn:
        conn.execute(
            """
            INSERT INTO fundamentals_cache (ticker, updated_at, payload)
            VALUES (?, ?, ?)
            ON CONFLICT(ticker) DO UPDATE SET
                updated_at = excluded.updated_at,
                payload = excluded.payload
            """,
            (ticker, time.time(), json.dumps(payload, ensure_ascii=False)),
        )
        conn.commit()
