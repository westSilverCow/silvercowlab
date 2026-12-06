from datetime import datetime, timedelta
import threading
import time
from typing import Optional
from zoneinfo import ZoneInfo

from app.analysis.screener import run_market_scan, run_single_market_scan
from app.config import OHLCV_CACHE_TTL_SEC
from app.data.cache import get_auto_batch_meta, set_auto_batch_meta
from app.data.fetcher import get_krx_listing
from app.models.schemas import AutoBatchStatus

KST = ZoneInfo("Asia/Seoul")
BATCH_HOUR = 16
BATCH_MINUTE = 15

_STOP_EVENT = threading.Event()
_SCHED_THREAD: Optional[threading.Thread] = None
_BATCH_LOCK = threading.Lock()
_BATCH_STATE: dict = {
    "running": False,
    "current_step": None,
}


def _compute_next_batch_run(now_kst: Optional[datetime] = None) -> datetime:
    """Return the next weekday 16:15 KST datetime strictly in the future (or now)."""
    cur = now_kst or datetime.now(KST)
    candidate = cur.replace(hour=BATCH_HOUR, minute=BATCH_MINUTE, second=0, microsecond=0)
    if candidate <= cur:
        candidate += timedelta(days=1)
    while candidate.weekday() >= 5:  # 5=Sat, 6=Sun
        candidate += timedelta(days=1)
    return candidate


def _format_next_run_korean(next_dt: datetime, now_kst: datetime) -> str:
    days_diff = (next_dt.date() - now_kst.date()).days
    weekday_names = ["월", "화", "수", "목", "금", "토", "일"]
    if days_diff == 0:
        day_prefix = "오늘"
    elif days_diff == 1:
        day_prefix = "내일"
    else:
        day_prefix = f"{next_dt.strftime('%m/%d')}({weekday_names[next_dt.weekday()]})"
    return f"{day_prefix} 오후 {BATCH_HOUR - 12}:{BATCH_MINUTE:02d} ({next_dt.strftime('%Y-%m-%d %H:%M')})"


def run_post_close_batch_once() -> None:
    """Execute the daily post-close incremental update for KOSPI, KOSDAQ, and 200 baseline."""
    with _BATCH_LOCK:
        if _BATCH_STATE["running"]:
            return
        _BATCH_STATE["running"] = True
        _BATCH_STATE["current_step"] = "KRX 종목 목록 갱신 중"

    t0 = time.time()
    try:
        get_krx_listing(force_refresh=True)

        with _BATCH_LOCK:
            _BATCH_STATE["current_step"] = "코스피 전종목 증분 스캔 중"
        kp = run_single_market_scan("KOSPI", max_workers=14)

        with _BATCH_LOCK:
            _BATCH_STATE["current_step"] = "코스닥 전종목 증분 스캔 중"
        kq = run_single_market_scan("KOSDAQ", max_workers=14)

        with _BATCH_LOCK:
            _BATCH_STATE["current_step"] = "시장 기준선(200종목) 갱신 중"
        run_market_scan(kospi_limit=120, kosdaq_limit=80, max_workers=10)

        now_str = datetime.now(KST).strftime("%Y-%m-%d %H:%M")
        elapsed = round(time.time() - t0, 1)
        set_auto_batch_meta(
            {
                "last_batch_date": datetime.now(KST).strftime("%Y-%m-%d"),
                "last_batch_at": now_str,
                "last_batch_status": "done",
                "last_batch_elapsed_sec": elapsed,
                "summary": f"코스피 {kp['universe_count']}종목 · 코스닥 {kq['universe_count']}종목 완료",
            }
        )
    except Exception as exc:
        now_str = datetime.now(KST).strftime("%Y-%m-%d %H:%M")
        set_auto_batch_meta(
            {
                "last_batch_date": datetime.now(KST).strftime("%Y-%m-%d"),
                "last_batch_at": now_str,
                "last_batch_status": "error",
                "last_batch_elapsed_sec": round(time.time() - t0, 1),
                "summary": str(exc),
            }
        )
    finally:
        with _BATCH_LOCK:
            _BATCH_STATE["running"] = False
            _BATCH_STATE["current_step"] = None


def _scheduler_loop() -> None:
    while not _STOP_EVENT.is_set():
        try:
            now_kst = datetime.now(KST)
            if now_kst.weekday() < 5:
                target_today = now_kst.replace(
                    hour=BATCH_HOUR, minute=BATCH_MINUTE, second=0, microsecond=0
                )
                if now_kst >= target_today:
                    meta = get_auto_batch_meta() or {}
                    today_str = now_kst.strftime("%Y-%m-%d")
                    if meta.get("last_batch_date") != today_str:
                        run_post_close_batch_once()
        except Exception:
            pass
        _STOP_EVENT.wait(30.0)


def start_daily_batch_scheduler() -> None:
    global _SCHED_THREAD
    if _SCHED_THREAD is not None and _SCHED_THREAD.is_alive():
        return
    _STOP_EVENT.clear()
    _SCHED_THREAD = threading.Thread(target=_scheduler_loop, daemon=True)
    _SCHED_THREAD.start()


def stop_daily_batch_scheduler() -> None:
    _STOP_EVENT.set()


def get_daily_batch_status() -> AutoBatchStatus:
    now_kst = datetime.now(KST)
    next_dt = _compute_next_batch_run(now_kst)
    meta = get_auto_batch_meta() or {}
    with _BATCH_LOCK:
        running = bool(_BATCH_STATE["running"])
        step = _BATCH_STATE["current_step"]

    return AutoBatchStatus(
        enabled=True,
        running=running,
        current_step=step,
        schedule_label="평일 장 마감 후 매일 오후 4시 15분 (KST) 자동 배치 실행",
        next_run_at=_format_next_run_korean(next_dt, now_kst),
        last_batch_at=meta.get("last_batch_at"),
        last_batch_status=meta.get("last_batch_status"),
        last_batch_summary=meta.get("summary"),
        cache_ttl_minutes=max(1, OHLCV_CACHE_TTL_SEC // 60),
    )
