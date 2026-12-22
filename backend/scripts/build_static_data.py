#!/usr/bin/env python3
"""Export pre-computed stock analysis, backtesting, and ranking static JSON bundles
for zero-cost Vercel + GitHub Actions hosting.
"""

from __future__ import annotations

import argparse
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor, as_completed
from concurrent.futures.process import BrokenProcessPool
from datetime import datetime
import json
from pathlib import Path
import sys
import time
from typing import Any, Dict, List
from zoneinfo import ZoneInfo

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.analysis.backtest import compute_score_history_and_backtest
from app.analysis.engine import analyze_stock
from app.analysis.screener import (
    get_leaderboard,
    get_market_baseline_summary,
    get_today_highlights,
    get_well_fitting_stocks,
    run_market_scan,
    run_single_market_scan,
)
from app.data.cache import (
    checkpoint_db,
    get_cached_fundamentals,
    get_market_cache_for_exchange,
    get_market_scan_cache,
    init_db,
    prune_and_compact_db,
)
from app.data.fetcher import fetch_daily_ohlcv, fetch_market_index, get_krx_listing
from app.data.fundamentals import fetch_company_fundamentals
from app.models.schemas import StockInfo


def _serialize_backtest_obj(bt_dict: dict[str, Any]) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for k, v in bt_dict.items():
        if hasattr(v, "model_dump"):
            out[k] = v.model_dump()
        elif isinstance(v, list):
            out[k] = [x.model_dump() if hasattr(x, "model_dump") else x for x in v]
        else:
            out[k] = v
    return out


def _write_json(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )


def _compress_overlays(
    overlays: dict[str, Any],
    candle_times: list[str],
    tail_bars: int = 180,
) -> dict[str, list[float | None]]:
    """Compress indicator overlay series to tail numeric lists aligned to compact_candles."""
    if not overlays or not candle_times:
        return {}
    aligned_times = candle_times[-tail_bars:]
    out: dict[str, list[float | None]] = {}
    for key, pts in overlays.items():
        if not isinstance(pts, list) or not pts:
            continue
        by_time: dict[str, float] = {}
        for pt in pts:
            if isinstance(pt, dict):
                t = pt.get("time")
                v = pt.get("value")
                if t is not None and v is not None:
                    by_time[str(t)] = round(float(v), 2)
        series = [by_time.get(t) for t in aligned_times]
        if any(v is not None for v in series):
            out[key] = series
    return out


def _export_one_stock(
    stock: StockInfo,
    kospi_df,
    kosdaq_df,
    out_stocks_dir: Path,
    allow_fund_scrape: bool = True,
    fund_cache_ttl_sec: int = 14 * 86400,
) -> bool:
    try:
        df, _ = fetch_daily_ohlcv(stock.code, years=10)
        if len(df) < 40:
            return False
        mkt_df = kosdaq_df if stock.market == "KOSDAQ" else kospi_df

        report = analyze_stock(
            stock=stock,
            df=df,
            timeframe="D",
            style="overall",
            market_df=mkt_df,
        )
        bt = compute_score_history_and_backtest(
            df=df,
            timeframe="D",
            style="overall",
            market_df=mkt_df,
            max_eval_points=42,
        )

        # Keep ~3.6 years (900 trading days) of OHLCV and compact 180-bar numeric overlays
        # so all ~2,700 stocks fit cleanly inside static CDN limits while retaining 10Y backtests.
        tail_df = df.tail(900)
        compact_candles = [
            [
                idx.strftime("%Y-%m-%d"),
                round(float(row["Open"]), 2),
                round(float(row["High"]), 2),
                round(float(row["Low"]), 2),
                round(float(row["Close"]), 2),
                round(float(row["Volume"]), 0),
            ]
            for idx, row in tail_df.iterrows()
        ]
        candle_times = [row[0] for row in compact_candles]

        analyze_dict = report.model_dump()
        compact_ov = _compress_overlays(
            analyze_dict.get("overlays", {}),
            candle_times=candle_times,
            tail_bars=180,
        )
        analyze_dict["overlays"] = {}

        bt_dict = _serialize_backtest_obj(bt)
        fund_dict = get_cached_fundamentals(stock.code, ttl_sec=fund_cache_ttl_sec)
        if fund_dict is None and allow_fund_scrape:
            try:
                fund_dict = fetch_company_fundamentals(stock).model_dump()
            except Exception:
                fund_dict = None
        if fund_dict is None:
            fund_dict = get_cached_fundamentals(
                stock.code, ttl_sec=fund_cache_ttl_sec, allow_stale=True
            )
        bundle = {
            "c": compact_candles,
            "a": analyze_dict,
            "b": bt_dict,
            "f": fund_dict,
            "ov": compact_ov,
        }
        _write_json(out_stocks_dir / f"{stock.code}.json", bundle)
        return True
    except Exception as exc:
        print(f"[WARN] failed exporting {stock.code} {stock.name}: {exc}")
        return False


def _mp_export_worker(
    args: tuple[dict, Any, Any, str, bool, int],
) -> tuple[str, bool]:
    st_dict, kospi_df, kosdaq_df, out_dir_str, allow_fund_scrape, fund_cache_ttl_sec = args
    st = StockInfo(**st_dict)
    ok = _export_one_stock(
        st,
        kospi_df,
        kosdaq_df,
        Path(out_dir_str),
        allow_fund_scrape=allow_fund_scrape,
        fund_cache_ttl_sec=fund_cache_ttl_sec,
    )
    return st.code, ok


def build_static_bundle(
    out_dir: Path,
    detail_count: int = 100,
    run_scans: bool = False,
    skip_scan_if_cached: bool = True,
    max_workers: int = 6,
    fund_daily_limit: int = 350,
) -> None:
    t0 = time.time()
    init_db()
    prune_stats = prune_and_compact_db()
    if (
        prune_stats["ohlcv_deleted"]
        or prune_stats["analysis_deleted"]
        or prune_stats["vacuumed"]
    ):
        print(
            f"[CACHE] Pruned ohlcv={prune_stats['ohlcv_deleted']}, "
            f"analysis={prune_stats['analysis_deleted']}, "
            f"vacuumed={prune_stats['vacuumed']} "
            f"({prune_stats['size_before_mb']:.1f}MB -> {prune_stats['size_after_mb']:.1f}MB)",
            flush=True,
        )

    rep_cache = get_market_scan_cache()
    kospi_cache = get_market_cache_for_exchange("KOSPI")
    kosdaq_cache = get_market_cache_for_exchange("KOSDAQ")

    if run_scans or not (skip_scan_if_cached and rep_cache):
        st1 = time.time()
        print("[1/5] Running representative 200-stock market scan...", flush=True)
        run_market_scan(max_workers=max_workers)
        rep_cache = get_market_scan_cache()
        print(f"[1/5] Representative scan done in {time.time() - st1:.1f}s", flush=True)

    if run_scans or not (skip_scan_if_cached and kospi_cache):
        st2 = time.time()
        print("[2/5] Running KOSPI full scan...", flush=True)
        last_kospi_log = [0]

        def _kospi_cb(done: int, total: int, ok: int) -> None:
            if done == total or done - last_kospi_log[0] >= 200:
                last_kospi_log[0] = done
                print(
                    f"  -> KOSPI {done}/{total} ({ok} ok) | elapsed={time.time() - st2:.1f}s",
                    flush=True,
                )

        run_single_market_scan("KOSPI", max_workers=max_workers, progress_cb=_kospi_cb)
        kospi_cache = get_market_cache_for_exchange("KOSPI")
        print(f"[2/5] KOSPI full scan done in {time.time() - st2:.1f}s", flush=True)

    if run_scans or not (skip_scan_if_cached and kosdaq_cache):
        st3 = time.time()
        print("[3/5] Running KOSDAQ full scan...", flush=True)
        last_kosdaq_log = [0]

        def _kosdaq_cb(done: int, total: int, ok: int) -> None:
            if done == total or done - last_kosdaq_log[0] >= 200:
                last_kosdaq_log[0] = done
                print(
                    f"  -> KOSDAQ {done}/{total} ({ok} ok) | elapsed={time.time() - st3:.1f}s",
                    flush=True,
                )

        run_single_market_scan("KOSDAQ", max_workers=max_workers, progress_cb=_kosdaq_cb)
        kosdaq_cache = get_market_cache_for_exchange("KOSDAQ")
        print(f"[3/5] KOSDAQ full scan done in {time.time() - st3:.1f}s", flush=True)

    st4 = time.time()
    print("[4/5] Exporting leaderboards, well-fitting rankings, and highlights...", flush=True)
    out_dir.mkdir(parents=True, exist_ok=True)

    # Market baseline
    base_buckets, base_u, base_upd = get_market_baseline_summary()
    _write_json(
        out_dir / "market_baseline.json",
        {
            "buckets": [b.model_dump() for b in base_buckets],
            "universe_count": base_u,
            "updated_at": base_upd,
        },
    )

    # Leaderboard meta & per-technique JSON
    tech_meta = (rep_cache or {}).get("tech_meta", [])
    _write_json(
        out_dir / "leaderboard_meta.json",
        {
            "ready": rep_cache is not None,
            "universe_count": (rep_cache or {}).get("universe_count", 0),
            "baseline_samples": (rep_cache or {}).get("baseline_samples", 0),
            "updated_at": (rep_cache or {}).get("updated_at"),
            "techniques": tech_meta,
        },
    )
    for meta in tech_meta:
        tid = meta["id"]
        try:
            lb = get_leaderboard(tid, limit=100).model_dump()
            _write_json(out_dir / "leaderboard" / f"{tid}.json", lb)
        except Exception as exc:
            print(f"[WARN] leaderboard {tid}: {exc}")

    # Well-fitting rankings per market + technique
    wf_dir = out_dir / "well_fitting"
    for mkt in ("KOSPI", "KOSDAQ"):
        catalog_written = False
        for meta in tech_meta:
            tid = meta["id"]
            try:
                wf = get_well_fitting_stocks(
                    market=mkt,
                    technique_id=tid,
                    sort_by="hits",
                    signal_filter="all",
                    exclude_na=False,
                    limit=150,
                ).model_dump()
                if not catalog_written:
                    _write_json(
                        wf_dir / f"catalog_{mkt}.json",
                        wf.get("techniques_catalog", []),
                    )
                    catalog_written = True
                # Deduplicate heavy catalog list from each per-technique file
                wf["techniques_catalog"] = []
                _write_json(wf_dir / f"{mkt}_{tid}.json", wf)
            except Exception as exc:
                print(f"[WARN] well_fitting {mkt}/{tid}: {exc}")

    # Today highlights (Top 10 overall & Top 10 historical hits)
    highlights = get_today_highlights(limit=10)
    _write_json(out_dir / "today_highlights.json", highlights.model_dump())

    # Collect snapshot scores for stocks_index.json
    snap_by_code: Dict[str, dict] = {}
    tech_names = {m["id"]: m["name"] for m in tech_meta if m.get("id") and m.get("name")}
    for c in (kospi_cache, kosdaq_cache, rep_cache):
        if not c:
            continue
        for s in c.get("stock_snapshots", []):
            code = s.get("code")
            if code and code not in snap_by_code:
                snap_by_code[code] = s

    print(f"[4/5] Leaderboards & highlights exported in {time.time() - st4:.1f}s", flush=True)
    st5 = time.time()
    target_label = "ALL" if detail_count <= 0 else str(detail_count)
    print(f"[5/5] Exporting detailed stock bundles (target={target_label}, fund_daily_limit={fund_daily_limit})...", flush=True)
    listing = get_krx_listing()
    by_code: Dict[str, StockInfo] = {s.code: s for s in listing}

    # Always include top overall + top hit highlight stocks + marcap-ordered stocks
    priority_codes: List[str] = []
    for h in highlights.top_overall_stocks + highlights.top_hit_stocks:
        if h.code in by_code and h.code not in priority_codes:
            priority_codes.append(h.code)
    for s in listing:
        if detail_count > 0 and len(priority_codes) >= detail_count:
            break
        if s.code not in priority_codes:
            priority_codes.append(s.code)

    detail_targets = [by_code[c] for c in priority_codes if c in by_code]
    fund_ttl_sec = 90 * 86400
    scrape_allowed_codes: set[str] = set()
    if fund_daily_limit == 0:
        scrape_allowed_codes = {s.code for s in detail_targets}
    elif fund_daily_limit > 0:
        uncached_or_stale: List[str] = []
        for s in detail_targets:
            if get_cached_fundamentals(s.code, ttl_sec=fund_ttl_sec) is None:
                uncached_or_stale.append(s.code)
            if len(uncached_or_stale) >= fund_daily_limit:
                break
        scrape_allowed_codes = set(uncached_or_stale)

    try:
        kospi_df = fetch_market_index("KOSPI", years=10)
    except Exception:
        kospi_df = None
    try:
        kosdaq_df = fetch_market_index("KOSDAQ", years=10)
    except Exception:
        kosdaq_df = None

    stocks_dir = out_dir / "stocks"
    stocks_dir.mkdir(parents=True, exist_ok=True)
    exported_codes: set[str] = set()

    tasks = [
        (
            st.model_dump(),
            kospi_df,
            kosdaq_df,
            str(stocks_dir),
            st.code in scrape_allowed_codes,
            fund_ttl_sec,
        )
        for st in detail_targets
    ]
    done_cnt = 0
    total_targets = len(detail_targets)
    last_tick = time.time()
    try:
        with ProcessPoolExecutor(max_workers=max(2, min(max_workers, 8))) as pool:
            futs = [pool.submit(_mp_export_worker, t) for t in tasks]
            for fut in as_completed(futs):
                code, ok = fut.result()
                done_cnt += 1
                if ok:
                    exported_codes.add(code)
                if done_cnt % 50 == 0 or done_cnt == total_targets:
                    now_t = time.time()
                    step_elapsed = now_t - st5
                    batch_sec = now_t - last_tick
                    last_tick = now_t
                    eta_min = ((total_targets - done_cnt) * (step_elapsed / max(1, done_cnt))) / 60.0
                    print(
                        f"  -> {done_cnt}/{total_targets} exported ({len(exported_codes)} ok) | "
                        f"50개={batch_sec:.1f}s | 누적={step_elapsed:.1f}s | ETA={eta_min:.1f}m",
                        flush=True,
                    )
    except (PermissionError, OSError, RuntimeError, BrokenProcessPool):
        exported_codes.clear()
        done_cnt = 0
        last_tick = time.time()
        with ThreadPoolExecutor(max_workers=max(2, min(max_workers, 6))) as pool:
            futs = {
                pool.submit(
                    _export_one_stock,
                    st,
                    kospi_df,
                    kosdaq_df,
                    stocks_dir,
                    st.code in scrape_allowed_codes,
                    fund_ttl_sec,
                ): st.code
                for st in detail_targets
            }
            for fut in as_completed(futs):
                code = futs[fut]
                done_cnt += 1
                if fut.result():
                    exported_codes.add(code)
                if done_cnt % 50 == 0 or done_cnt == total_targets:
                    now_t = time.time()
                    step_elapsed = now_t - st5
                    batch_sec = now_t - last_tick
                    last_tick = now_t
                    eta_min = ((total_targets - done_cnt) * (step_elapsed / max(1, done_cnt))) / 60.0
                    print(
                        f"  -> {done_cnt}/{total_targets} exported ({len(exported_codes)} ok) | "
                        f"50개={batch_sec:.1f}s | 누적={step_elapsed:.1f}s | ETA={eta_min:.1f}m",
                        flush=True,
                    )
    print(f"[5/5] Stock bundles exported in {time.time() - st5:.1f}s", flush=True)

    # Build lightweight stocks_index.json across all listed stocks
    index_rows = []
    for st in listing:
        snap = snap_by_code.get(st.code, {})
        best_tid = None
        best_rel = -1.0
        best_rate = None
        best_hit = None
        best_tot = None
        for tid, p in snap.get("tech_perf", {}).items():
            h_cnt, tot = int(p[0]), int(p[1])
            if tot < 5:
                continue
            rel = (h_cnt + 3.0) / (tot + 6.0)
            if rel > best_rel:
                best_rel = rel
                best_tid = tid
                best_rate = round((h_cnt / tot) * 100.0, 1)
                best_hit = h_cnt
                best_tot = tot

        index_rows.append(
            {
                "code": st.code,
                "name": st.name,
                "market": st.market,
                "close": float(snap.get("close") or st.close or 0.0) or None,
                "change_ratio": st.change_ratio,
                "marcap": st.marcap,
                "overall_score": snap.get("overall_score"),
                "hit_rate": best_rate,
                "hit_count": best_hit,
                "total_judged": best_tot,
                "best_tech_name": tech_names.get(best_tid, best_tid) if best_tid else None,
                "has_detail": st.code in exported_codes,
            }
        )

    _write_json(out_dir / "stocks_index.json", index_rows)

    now_kst = datetime.now(ZoneInfo("Asia/Seoul")).strftime("%Y-%m-%d %H:%M KST")
    _write_json(
        out_dir / "meta.json",
        {
            "mode": "static",
            "updated_at": now_kst,
            "universe_count": (rep_cache or {}).get("universe_count", 0),
            "kospi_count": int((kospi_cache or {}).get("universe_count", 0)),
            "kosdaq_count": int((kosdaq_cache or {}).get("universe_count", 0)),
            "detail_count": len(exported_codes),
            "baseline_samples": (rep_cache or {}).get("baseline_samples", 0),
        },
    )
    checkpoint_db()
    print(f"[DONE] Static data bundle built in {time.time() - t0:.1f}s -> {out_dir}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Build static JSON datasets for Vercel.")
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=Path(__file__).resolve().parents[2] / "frontend" / "public" / "data",
    )
    parser.add_argument(
        "--detail-count",
        type=int,
        default=100,
        help="Number of top stocks to export (0 = export all listed stocks)",
    )
    parser.add_argument(
        "--fund-daily-limit",
        type=int,
        default=350,
        help="Max uncached/stale fundamentals scrapes per run (0 = unlimited, -1 = cached only)",
    )
    parser.add_argument("--force-scan", action="store_true")
    parser.add_argument("--max-workers", type=int, default=6)
    args = parser.parse_args()

    build_static_bundle(
        out_dir=args.out_dir,
        detail_count=args.detail_count,
        run_scans=args.force_scan,
        skip_scan_if_cached=not args.force_scan,
        max_workers=args.max_workers,
        fund_daily_limit=args.fund_daily_limit,
    )


if __name__ == "__main__":
    main()
