from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor, as_completed
from concurrent.futures.process import BrokenProcessPool
from datetime import datetime
import threading
import time
from typing import Any, Dict, List, Optional, Tuple
import numpy as np
import pandas as pd

from app.analysis.backtest import (
    BEAR_ACCURACY_CUTOFF,
    BULL_ACCURACY_CUTOFF,
    SCORE_BUCKETS,
    _forward_stats_for_indices,
)
from app.analysis.engine import _evaluate_all_techniques, compute_weighted_score
from app.data.cache import (
    get_market_cache_for_exchange,
    get_market_scan_cache,
    set_market_cache_for_exchange,
    set_market_scan_cache,
)
from app.data.fetcher import fetch_daily_ohlcv, fetch_market_index, get_krx_listing
from app.models.schemas import (
    BacktestBucketStats,
    HighReliabilityStockEntry,
    HighReliabilityStocksResponse,
    LeaderboardEntry,
    LeaderboardResponse,
    MarketScanJobStatus,
    MarketTechniqueReliability,
    MatchedReliableTechnique,
    StockInfo,
    TodayHighlightStock,
    TodayHighlightsResponse,
    WellFittingCompanyEntry,
    WellFittingStocksResponse,
    WellFittingTechniqueOption,
)

_SCAN_LOCK = threading.Lock()
_SCAN_JOBS: Dict[str, dict] = {}


def _select_representative_universe(
    kospi_limit: int = 120, kosdaq_limit: int = 80
) -> List[StockInfo]:
    listing = get_krx_listing()
    kospi = [s for s in listing if s.market == "KOSPI"][:kospi_limit]
    kosdaq = [s for s in listing if s.market == "KOSDAQ"][:kosdaq_limit]
    return kospi + kosdaq


def _select_market_universe(market: str) -> List[StockInfo]:
    mkt = market.strip().upper()
    listing = get_krx_listing()
    return [s for s in listing if s.market == mkt]


def _analyze_one_stock_for_scan(
    stock: StockInfo,
    kospi_df: Optional[pd.DataFrame],
    kosdaq_df: Optional[pd.DataFrame],
    include_baseline: bool = True,
    include_tech_history: bool = False,
) -> Optional[dict[str, Any]]:
    try:
        df, _ = fetch_daily_ohlcv(stock.code, years=2)
        if len(df) < 65:
            return None
        mkt_df = kosdaq_df if stock.market == "KOSDAQ" else kospi_df

        # Latest 50-technique snapshot
        techs, _ = _evaluate_all_techniques(df, market_df=mkt_df)
        overall = compute_weighted_score(techs, "overall")
        latest_close = float(df["Close"].iloc[-1])

        tech_rows = {}
        for t in techs:
            if t.status != "na" and t.score is not None:
                tech_rows[t.id] = {
                    "score": float(t.score),
                    "signal_label": t.signal_label,
                    "summary_easy": t.summary_easy,
                }

        bucket_obs: Dict[str, List[dict]] = {lbl: [] for lbl, _, _ in SCORE_BUCKETS}
        tech_obs: Dict[str, dict] = {}
        if include_baseline or include_tech_history:
            n = len(df)
            eval_indices = sorted(
                set(int(i) for i in np.linspace(50, n - 6, num=min(15, max(2, n - 56)), dtype=int))
            )
            closes = df["Close"].to_numpy(dtype=float)
            lows = df["Low"].to_numpy(dtype=float)

            for idx in eval_indices:
                df_slice = df.iloc[: idx + 1]
                dt_slice = df_slice.index[-1]
                mkt_slice = mkt_df[mkt_df.index <= dt_slice] if mkt_df is not None else None
                t_slice, _ = _evaluate_all_techniques(df_slice, market_df=mkt_slice)
                r5 = ((closes[idx + 5] - closes[idx]) / closes[idx] * 100.0) if idx + 5 < n else None

                if include_baseline:
                    sc = compute_weighted_score(t_slice, "overall")
                    st = _forward_stats_for_indices(closes, lows, [idx], 5, 20, 60)
                    for lbl, lo, hi in SCORE_BUCKETS:
                        if lo <= sc < hi:
                            r20 = ((closes[idx + 20] - closes[idx]) / closes[idx] * 100.0) if idx + 20 < n else None
                            r60 = ((closes[idx + 60] - closes[idx]) / closes[idx] * 100.0) if idx + 60 < n else None
                            bucket_obs[lbl].append(
                                {"r5": r5, "r20": r20, "r60": r60, "mdd20": st["avg_mdd_20"]}
                            )
                            break

                if r5 is not None:
                    for t in t_slice:
                        if t.status == "na" or t.score is None:
                            continue
                        tobs = tech_obs.get(t.id)
                        if tobs is None:
                            tobs = {
                                "bull_total": 0,
                                "bull_hit": 0,
                                "bull_rets": [],
                                "bear_total": 0,
                                "bear_hit": 0,
                                "bear_rets": [],
                            }
                            tech_obs[t.id] = tobs
                        if t.score >= BULL_ACCURACY_CUTOFF:
                            tobs["bull_total"] += 1
                            tobs["bull_rets"].append(r5)
                            if r5 > 0:
                                tobs["bull_hit"] += 1
                        elif t.score < BEAR_ACCURACY_CUTOFF:
                            tobs["bear_total"] += 1
                            tobs["bear_rets"].append(r5)
                            if r5 < 0:
                                tobs["bear_hit"] += 1

        # Compact per-stock technique accuracy: [hit_count, total_judged, bull_hit, bull_total, bear_hit, bear_total]
        tech_perf: Dict[str, List[int]] = {}
        for tid, tobs in tech_obs.items():
            b_hit = int(tobs["bull_hit"])
            b_tot = int(tobs["bull_total"])
            s_hit = int(tobs["bear_hit"])
            s_tot = int(tobs["bear_total"])
            tot = b_tot + s_tot
            if tot > 0:
                tech_perf[tid] = [b_hit + s_hit, tot, b_hit, b_tot, s_hit, s_tot]

        return {
            "stock": {
                "code": stock.code,
                "name": stock.name,
                "market": stock.market,
                "close": latest_close,
                "overall_score": overall,
            },
            "tech_meta": [
                {"id": t.id, "name": t.name, "category": t.category} for t in techs
            ],
            "tech_rows": tech_rows,
            "tech_perf": tech_perf,
            "bucket_obs": bucket_obs,
            "tech_obs": tech_obs,
        }
    except Exception:
        return None


def _mp_scan_stock_worker(args: tuple) -> Optional[dict[str, Any]]:
    stock_dict, kospi_df, kosdaq_df, include_baseline, include_tech_history = args
    return _analyze_one_stock_for_scan(
        StockInfo(**stock_dict),
        kospi_df,
        kosdaq_df,
        include_baseline=include_baseline,
        include_tech_history=include_tech_history,
    )


def _aggregate_market_buckets(
    bucket_obs_list: List[Dict[str, List[dict]]]
) -> List[BacktestBucketStats]:
    out: List[BacktestBucketStats] = []
    for label, lo, hi in SCORE_BUCKETS:
        all_obs = []
        for bmap in bucket_obs_list:
            all_obs.extend(bmap.get(label, []))

        def _agg(key: str) -> Tuple[float, float]:
            vals = [o[key] for o in all_obs if o[key] is not None]
            if not vals:
                return 0.0, 0.0
            wins = sum(1 for v in vals if v > 0)
            return round((wins / len(vals)) * 100.0, 1), round(float(np.mean(vals)), 2)

        wr5, ret5 = _agg("r5")
        wr20, ret20 = _agg("r20")
        wr60, ret60 = _agg("r60")
        mdds = [o["mdd20"] for o in all_obs if o["mdd20"] is not None]
        avg_mdd = round(float(np.mean(mdds)), 2) if mdds else 0.0
        n_mid = sum(1 for o in all_obs if o["r20"] is not None)

        out.append(
            BacktestBucketStats(
                bucket_label=label,
                min_score=lo,
                max_score=hi,
                sample_count=n_mid,
                win_rate_5=wr5,
                avg_return_5=ret5,
                win_rate_20=wr20,
                avg_return_20=ret20,
                win_rate_60=wr60,
                avg_return_60=ret60,
                avg_mdd_20=avg_mdd,
            )
        )
    return out


def run_market_scan(
    kospi_limit: int = 120, kosdaq_limit: int = 80, max_workers: int = 8
) -> dict[str, Any]:
    """Scan representative Korean stocks to build 50-technique Top 100 leaderboards and market baseline."""
    universe = _select_representative_universe(kospi_limit=kospi_limit, kosdaq_limit=kosdaq_limit)
    try:
        kospi_df = fetch_market_index("KOSPI", years=2)
    except Exception:
        kospi_df = None
    try:
        kosdaq_df = fetch_market_index("KOSDAQ", years=2)
    except Exception:
        kosdaq_df = None

    results: List[dict[str, Any]] = []
    with ThreadPoolExecutor(max_workers=max_workers) as pool:
        futures = [
            pool.submit(_analyze_one_stock_for_scan, st, kospi_df, kosdaq_df, idx < 80)
            for idx, st in enumerate(universe)
        ]
        for fut in as_completed(futures):
            res = fut.result()
            if res is not None:
                results.append(res)

    if not results:
        raise RuntimeError("시장 스캔에서 유효한 종목 데이터를 수집하지 못했습니다.")

    tech_meta = results[0]["tech_meta"]
    leaderboards: Dict[str, List[dict]] = {}
    for meta in tech_meta:
        tid = meta["id"]
        matched = []
        for r in results:
            row = r["tech_rows"].get(tid)
            if row is None:
                continue
            st = r["stock"]
            matched.append(
                {
                    "code": st["code"],
                    "name": st["name"],
                    "market": st["market"],
                    "close": st["close"],
                    "technique_score": row["score"],
                    "overall_score": st["overall_score"],
                    "signal_label": row["signal_label"],
                    "summary_easy": row["summary_easy"],
                }
            )
        matched.sort(key=lambda x: (x["technique_score"], x["overall_score"]), reverse=True)
        entries = []
        for idx, item in enumerate(matched[:100], start=1):
            entries.append({"rank": idx, **item})
        leaderboards[tid] = entries

    baseline_buckets = [
        b.model_dump()
        for b in _aggregate_market_buckets([r["bucket_obs"] for r in results])
    ]
    tech_reliability = _aggregate_technique_reliability(
        tech_meta, [r.get("tech_obs", {}) for r in results]
    )
    stock_snapshots = [
        {
            "code": r["stock"]["code"],
            "name": r["stock"]["name"],
            "market": r["stock"]["market"],
            "close": r["stock"]["close"],
            "overall_score": r["stock"]["overall_score"],
            "tech_scores": {
                tid: [row["score"], row["signal_label"]]
                for tid, row in r["tech_rows"].items()
            },
        }
        for r in results
    ]
    updated_at_iso = datetime.now().strftime("%Y-%m-%d %H:%M")

    payload = {
        "updated_at": updated_at_iso,
        "tech_meta": tech_meta,
        "leaderboards": leaderboards,
        "baseline_buckets": baseline_buckets,
        "technique_reliability": tech_reliability,
        "stock_snapshots": stock_snapshots,
    }
    set_market_scan_cache(len(results), payload)
    return {**payload, "universe_count": len(results)}


def _aggregate_technique_reliability(
    tech_meta: List[dict], tech_obs_list: List[Dict[str, dict]]
) -> List[dict]:
    out: List[dict] = []
    for meta in tech_meta:
        tid = meta["id"]
        b_tot = 0
        b_hit = 0
        b_rets: List[float] = []
        s_tot = 0
        s_hit = 0
        s_rets: List[float] = []

        for omap in tech_obs_list:
            row = omap.get(tid)
            if not row:
                continue
            b_tot += int(row.get("bull_total", 0))
            b_hit += int(row.get("bull_hit", 0))
            b_rets.extend(row.get("bull_rets", []))
            s_tot += int(row.get("bear_total", 0))
            s_hit += int(row.get("bear_hit", 0))
            s_rets.extend(row.get("bear_rets", []))

        t_judged = b_tot + s_tot
        t_hit = b_hit + s_hit
        t_miss = t_judged - t_hit
        hit_rate = round((t_hit / t_judged) * 100.0, 1) if t_judged > 0 else 0.0
        rel_score = round(((t_hit + 3.0) / (t_judged + 6.0)) * 100.0, 1) if t_judged > 0 else 0.0
        avg_bull = round(float(np.mean(b_rets)), 2) if b_rets else None
        avg_bear = round(float(np.mean(s_rets)), 2) if s_rets else None

        out.append(
            {
                "rank": 0,
                "id": tid,
                "name": meta["name"],
                "category": meta["category"],
                "total_judged": t_judged,
                "hit_count": t_hit,
                "miss_count": t_miss,
                "hit_rate": hit_rate,
                "reliability_score": rel_score,
                "avg_bull_return": avg_bull,
                "avg_bear_return": avg_bear,
            }
        )

    out.sort(
        key=lambda x: (1 if x["total_judged"] > 0 else 0, x["reliability_score"], x["hit_rate"], x["hit_count"]),
        reverse=True,
    )
    for i, item in enumerate(out, start=1):
        item["rank"] = i
    return out


def _ensure_reliability_and_snapshots(cached: dict) -> dict:
    """Backfill technique_reliability / stock_snapshots if cache predates this feature."""
    has_rel = bool(cached.get("technique_reliability"))
    has_snaps = bool(cached.get("stock_snapshots"))
    if has_rel and has_snaps:
        return cached

    updated = dict(cached)
    if not has_snaps:
        snap_map: Dict[str, dict] = {}
        for tid, entries in cached.get("leaderboards", {}).items():
            for e in entries:
                code = e["code"]
                s = snap_map.get(code)
                if s is None:
                    s = {
                        "code": code,
                        "name": e["name"],
                        "market": e["market"],
                        "close": e["close"],
                        "overall_score": e["overall_score"],
                        "tech_scores": {},
                    }
                    snap_map[code] = s
                s["tech_scores"][tid] = [e["technique_score"], e["signal_label"]]
        updated["stock_snapshots"] = list(snap_map.values())

    if not has_rel:
        universe = _select_representative_universe(kospi_limit=20, kosdaq_limit=10)
        try:
            kospi_df = fetch_market_index("KOSPI", years=2)
        except Exception:
            kospi_df = None
        try:
            kosdaq_df = fetch_market_index("KOSDAQ", years=2)
        except Exception:
            kosdaq_df = None
        obs_list: List[Dict[str, dict]] = []
        with ThreadPoolExecutor(max_workers=6) as pool:
            futs = [
                pool.submit(_analyze_one_stock_for_scan, st, kospi_df, kosdaq_df, True)
                for st in universe
            ]
            for fut in as_completed(futs):
                r = fut.result()
                if r is not None and r.get("tech_obs"):
                    obs_list.append(r["tech_obs"])
        updated["technique_reliability"] = _aggregate_technique_reliability(
            cached.get("tech_meta", []), obs_list
        )

    set_market_scan_cache(cached.get("universe_count", len(updated["stock_snapshots"])), updated)
    return updated


def run_single_market_scan(
    market: str, max_workers: int = 8, progress_cb: Optional[Any] = None
) -> dict[str, Any]:
    """Scan ALL listed stocks in one market (KOSPI or KOSDAQ) with per-stock 15-point tech hit tracking."""
    mkt = market.strip().upper()
    if mkt not in ("KOSPI", "KOSDAQ"):
        raise ValueError("market must be KOSPI or KOSDAQ")

    universe = _select_market_universe(mkt)
    total_listed = len(universe)
    try:
        mkt_df = fetch_market_index(mkt, years=2)
    except Exception:
        mkt_df = None

    kospi_df = mkt_df if mkt == "KOSPI" else None
    kosdaq_df = mkt_df if mkt == "KOSDAQ" else None

    tasks = [
        (st.model_dump(), kospi_df, kosdaq_df, False, True)
        for st in universe
    ]

    results: List[dict[str, Any]] = []
    processed = 0
    try:
        with ProcessPoolExecutor(max_workers=min(max_workers, 8)) as pool:
            for res in pool.map(_mp_scan_stock_worker, tasks, chunksize=8):
                processed += 1
                if res is not None:
                    results.append(res)
                if progress_cb is not None:
                    progress_cb(processed, total_listed, len(results))
    except (PermissionError, OSError, RuntimeError, BrokenProcessPool):
        results = []
        processed = 0
        with ThreadPoolExecutor(max_workers=10) as pool:
            futures = [
                pool.submit(_analyze_one_stock_for_scan, st, kospi_df, kosdaq_df, False, True)
                for st in universe
            ]
            for fut in as_completed(futures):
                processed += 1
                res = fut.result()
                if res is not None:
                    results.append(res)
                if progress_cb is not None:
                    progress_cb(processed, total_listed, len(results))

    if not results:
        raise RuntimeError(f"{mkt} 전종목 스캔에서 유효한 데이터를 수집하지 못했습니다.")

    tech_meta = results[0]["tech_meta"]
    tech_reliability = _aggregate_technique_reliability(
        tech_meta, [r.get("tech_obs", {}) for r in results if r.get("tech_obs")]
    )
    stock_snapshots = [
        {
            "code": r["stock"]["code"],
            "name": r["stock"]["name"],
            "market": r["stock"]["market"],
            "close": r["stock"]["close"],
            "overall_score": r["stock"]["overall_score"],
            "tech_scores": {
                tid: [row["score"], row["signal_label"]]
                for tid, row in r["tech_rows"].items()
            },
            "tech_perf": r.get("tech_perf", {}),
        }
        for r in results
    ]
    updated_at_iso = datetime.now().strftime("%Y-%m-%d %H:%M")

    payload = {
        "market": mkt,
        "updated_at": updated_at_iso,
        "total_listed": total_listed,
        "eval_checkpoints_count": 15,
        "tech_meta": tech_meta,
        "technique_reliability": tech_reliability,
        "stock_snapshots": stock_snapshots,
    }
    set_market_cache_for_exchange(mkt, len(results), payload)
    return {**payload, "universe_count": len(results)}


def get_market_scan_job_status(market: str) -> MarketScanJobStatus:
    mkt = market.strip().upper()
    if mkt not in ("KOSPI", "KOSDAQ"):
        raise ValueError("market must be KOSPI or KOSDAQ")

    total_listed = len(_select_market_universe(mkt))
    cached = get_market_cache_for_exchange(mkt)

    with _SCAN_LOCK:
        job = dict(_SCAN_JOBS.get(mkt, {}))

    status = job.get("status", "idle")
    elapsed = (
        round(time.time() - job["started_at"], 1)
        if status == "running" and job.get("started_at")
        else float(job.get("elapsed_sec", 0.0))
    )

    return MarketScanJobStatus(
        market=mkt,
        status=status,
        processed=int(job.get("processed", 0)),
        total=int(job.get("total", total_listed)),
        succeeded=int(job.get("succeeded", 0)),
        elapsed_sec=elapsed,
        ready=cached is not None,
        universe_count=int(cached.get("universe_count", 0)) if cached else 0,
        total_listed=total_listed,
        updated_at=cached.get("updated_at") if cached else None,
        error=job.get("error"),
    )


def start_market_scan_job(market: str) -> MarketScanJobStatus:
    mkt = market.strip().upper()
    if mkt not in ("KOSPI", "KOSDAQ"):
        raise ValueError("market must be KOSPI or KOSDAQ")

    total_listed = len(_select_market_universe(mkt))
    with _SCAN_LOCK:
        existing = _SCAN_JOBS.get(mkt)
        if existing and existing.get("status") == "running":
            pass
        else:
            _SCAN_JOBS[mkt] = {
                "status": "running",
                "processed": 0,
                "total": total_listed,
                "succeeded": 0,
                "started_at": time.time(),
                "elapsed_sec": 0.0,
                "error": None,
            }

            def _progress_cb(proc: int, tot: int, succ: int):
                with _SCAN_LOCK:
                    j = _SCAN_JOBS.get(mkt)
                    if j:
                        j["processed"] = proc
                        j["total"] = tot
                        j["succeeded"] = succ

            def _worker():
                t0 = time.time()
                try:
                    res = run_single_market_scan(mkt, max_workers=14, progress_cb=_progress_cb)
                    with _SCAN_LOCK:
                        _SCAN_JOBS[mkt] = {
                            "status": "done",
                            "processed": total_listed,
                            "total": total_listed,
                            "succeeded": res["universe_count"],
                            "elapsed_sec": round(time.time() - t0, 1),
                            "error": None,
                        }
                except Exception as exc:
                    with _SCAN_LOCK:
                        _SCAN_JOBS[mkt] = {
                            "status": "error",
                            "processed": _SCAN_JOBS.get(mkt, {}).get("processed", 0),
                            "total": total_listed,
                            "succeeded": _SCAN_JOBS.get(mkt, {}).get("succeeded", 0),
                            "elapsed_sec": round(time.time() - t0, 1),
                            "error": str(exc),
                        }

            threading.Thread(target=_worker, daemon=True).start()

    return get_market_scan_job_status(mkt)


def get_high_reliability_stocks(
    market: str = "KOSPI",
    top_k: int = 10,
    technique_id: Optional[str] = None,
    direction: str = "bullish",
    min_score: float = 60.0,
    max_bear_score: float = 45.0,
    limit: int = 100,
) -> HighReliabilityStocksResponse:
    mkt = market.strip().upper()
    if mkt not in ("KOSPI", "KOSDAQ"):
        mkt = "KOSPI"

    total_listed = len(_select_market_universe(mkt))
    cached = get_market_cache_for_exchange(mkt)
    if cached is None:
        return HighReliabilityStocksResponse(
            market=mkt,
            ready=False,
            updated_at=None,
            universe_count=0,
            total_listed=total_listed,
            direction=direction,
            top_k=top_k,
            trusted_techniques=[],
            selected_technique_ids=[],
            stocks=[],
        )

    rel_rows = cached.get("technique_reliability", [])
    trusted_models = [MarketTechniqueReliability(**r) for r in rel_rows]

    if technique_id:
        selected = [r for r in rel_rows if r["id"] == technique_id]
        if not selected:
            raise KeyError(f"알 수 없는 기법 ID: {technique_id}")
    else:
        selected = rel_rows[: max(1, min(top_k, len(rel_rows)))]

    selected_ids = [r["id"] for r in selected]
    sel_meta_map = {r["id"]: r for r in selected}
    snapshots = cached.get("stock_snapshots", [])

    candidates: List[dict] = []
    for snap in snapshots:
        tscores = snap.get("tech_scores", {})
        matched_techs: List[MatchedReliableTechnique] = []
        for tid in selected_ids:
            val = tscores.get(tid)
            if not val:
                continue
            sc_val = float(val[0])
            sig_lbl = str(val[1])
            is_match = (sc_val >= min_score) if direction == "bullish" else (sc_val < max_bear_score)
            if is_match:
                tmeta = sel_meta_map[tid]
                matched_techs.append(
                    MatchedReliableTechnique(
                        id=tid,
                        name=tmeta["name"],
                        rank=tmeta["rank"],
                        reliability_score=tmeta["reliability_score"],
                        hit_rate=tmeta["hit_rate"],
                        stock_score=sc_val,
                        signal_label=sig_lbl,
                    )
                )

        if not matched_techs:
            continue

        matched_techs.sort(key=lambda m: (m.rank, -m.stock_score if direction == "bullish" else m.stock_score))
        avg_sc = round(sum(m.stock_score for m in matched_techs) / len(matched_techs), 1)
        candidates.append(
            {
                "code": snap["code"],
                "name": snap["name"],
                "market": snap["market"],
                "close": snap["close"],
                "overall_score": snap["overall_score"],
                "matched_count": len(matched_techs),
                "total_trusted": len(selected_ids),
                "avg_trusted_score": avg_sc,
                "matched_techniques": matched_techs,
            }
        )

    if direction == "bullish":
        candidates.sort(
            key=lambda c: (c["matched_count"], c["avg_trusted_score"], c["overall_score"]),
            reverse=True,
        )
    else:
        candidates.sort(
            key=lambda c: (c["matched_count"], -c["avg_trusted_score"], -c["overall_score"]),
            reverse=True,
        )

    stocks_out = [
        HighReliabilityStockEntry(rank=i + 1, **c)
        for i, c in enumerate(candidates[:limit])
    ]

    return HighReliabilityStocksResponse(
        market=mkt,
        ready=True,
        updated_at=cached.get("updated_at"),
        universe_count=cached.get("universe_count", len(snapshots)),
        total_listed=int(cached.get("total_listed", total_listed)),
        direction=direction,
        top_k=len(selected_ids),
        trusted_techniques=trusted_models,
        selected_technique_ids=selected_ids,
        stocks=stocks_out,
    )


def get_well_fitting_stocks(
    market: str = "KOSPI",
    technique_id: Optional[str] = None,
    sort_by: str = "hits",
    signal_filter: str = "all",
    exclude_na: bool = False,
    limit: int = 100,
) -> WellFittingStocksResponse:
    """For a selected technique, rank companies in KOSPI or KOSDAQ by highest hit count (1위~)."""
    mkt = market.strip().upper()
    if mkt not in ("KOSPI", "KOSDAQ"):
        mkt = "KOSPI"

    total_listed = len(_select_market_universe(mkt))
    cached = get_market_cache_for_exchange(mkt)
    if cached is None:
        return WellFittingStocksResponse(
            market=mkt,
            ready=False,
            has_per_stock_perf=False,
            updated_at=None,
            universe_count=0,
            total_listed=total_listed,
            technique_id=technique_id or "struct_dow",
            technique_name="다우 이론",
            technique_category="1. 거시 추세 · 시장 구조",
            sort_by=sort_by,
            signal_filter=signal_filter,
            techniques_catalog=[],
            entries=[],
        )

    rel_rows = cached.get("technique_reliability", [])
    snapshots = cached.get("stock_snapshots", [])
    has_perf = any(bool(s.get("tech_perf")) for s in snapshots[:20])

    # Max hit count observed per technique across stocks in this market
    max_hits_map: Dict[str, int] = {}
    for snap in snapshots:
        for tid, p in snap.get("tech_perf", {}).items():
            if int(p[0]) > max_hits_map.get(tid, 0):
                max_hits_map[tid] = int(p[0])

    catalog = [
        WellFittingTechniqueOption(
            id=r["id"],
            name=r["name"],
            category=r["category"],
            rank=r["rank"],
            hit_rate=r["hit_rate"],
            reliability_score=r["reliability_score"],
            max_hit_count=max_hits_map.get(r["id"], 0),
        )
        for r in rel_rows
    ]

    rel_map = {r["id"]: r for r in rel_rows}
    chosen_tid = technique_id if (technique_id and technique_id in rel_map) else (
        rel_rows[0]["id"] if rel_rows else "struct_dow"
    )
    chosen_meta = rel_map.get(chosen_tid, {"name": chosen_tid, "category": ""})

    raw_entries: List[dict] = []
    for snap in snapshots:
        perf = snap.get("tech_perf", {}).get(chosen_tid)
        if not perf:
            continue
        hit_cnt, total_judged, b_hit, b_tot, s_hit, s_tot = [int(x) for x in perf]
        if total_judged <= 0:
            continue

        cur_row = snap.get("tech_scores", {}).get(chosen_tid)
        cur_score = float(cur_row[0]) if cur_row else None
        cur_label = str(cur_row[1]) if cur_row else "미감지"

        if exclude_na and cur_score is None:
            continue
        if signal_filter == "bullish" and (cur_score is None or cur_score < BULL_ACCURACY_CUTOFF):
            continue
        if signal_filter == "bearish" and (cur_score is None or cur_score >= BEAR_ACCURACY_CUTOFF):
            continue

        miss_cnt = total_judged - hit_cnt
        hit_rate = round((hit_cnt / total_judged) * 100.0, 1)
        rel_score = round(((hit_cnt + 3.0) / (total_judged + 6.0)) * 100.0, 1)

        raw_entries.append(
            {
                "code": snap["code"],
                "name": snap["name"],
                "market": snap["market"],
                "close": snap["close"],
                "overall_score": snap["overall_score"],
                "hit_count": hit_cnt,
                "total_judged": total_judged,
                "miss_count": miss_cnt,
                "hit_rate": hit_rate,
                "reliability_score": rel_score,
                "bull_hit": b_hit,
                "bull_total": b_tot,
                "bear_hit": s_hit,
                "bear_total": s_tot,
                "current_score": cur_score,
                "current_signal_label": cur_label,
            }
        )

    if sort_by == "rate":
        raw_entries.sort(
            key=lambda e: (1 if e["total_judged"] >= 5 else 0, e["hit_rate"], e["hit_count"], e["current_score"] or 0.0),
            reverse=True,
        )
    elif sort_by == "reliability":
        raw_entries.sort(
            key=lambda e: (e["reliability_score"], e["hit_count"], e["hit_rate"]),
            reverse=True,
        )
    else:
        # Default "hits": highest hit_count ranks #1 (많이 맞출수록 1위)
        raw_entries.sort(
            key=lambda e: (e["hit_count"], e["hit_rate"], e["current_score"] or 0.0, e["overall_score"]),
            reverse=True,
        )

    entries_out = [
        WellFittingCompanyEntry(rank=i + 1, **item)
        for i, item in enumerate(raw_entries[:limit])
    ]

    return WellFittingStocksResponse(
        market=mkt,
        ready=True,
        has_per_stock_perf=has_perf,
        updated_at=cached.get("updated_at"),
        universe_count=cached.get("universe_count", len(snapshots)),
        total_listed=int(cached.get("total_listed", total_listed)),
        technique_id=chosen_tid,
        technique_name=chosen_meta["name"],
        technique_category=chosen_meta["category"],
        eval_checkpoints_count=int(cached.get("eval_checkpoints_count", 15)),
        sort_by=sort_by,
        signal_filter=signal_filter,
        techniques_catalog=catalog,
        entries=entries_out,
    )


def get_leaderboard(technique_id: str, limit: int = 100) -> LeaderboardResponse:
    cached = get_market_scan_cache()
    if cached is None:
        raise LookupError("아직 국내 주요 종목 스캔 데이터가 생성되지 않았습니다. '시장 스캔 실행'을 눌러 주세요.")

    meta_map = {m["id"]: m for m in cached.get("tech_meta", [])}
    if technique_id not in meta_map:
        raise KeyError(f"알 수 없는 기법 ID: {technique_id}")

    meta = meta_map[technique_id]
    raw_entries = cached.get("leaderboards", {}).get(technique_id, [])
    entries = [LeaderboardEntry(**e) for e in raw_entries[:limit]]

    return LeaderboardResponse(
        technique_id=technique_id,
        technique_name=meta["name"],
        category=meta["category"],
        universe_count=cached.get("universe_count", 0),
        matched_count=len(raw_entries),
        updated_at=cached.get("updated_at"),
        entries=entries,
    )


def get_market_baseline_summary() -> tuple[List[BacktestBucketStats], int, Optional[str]]:
    cached = get_market_scan_cache()
    if cached is None:
        return [], 0, None
    buckets = [BacktestBucketStats(**b) for b in cached.get("baseline_buckets", [])]
    return buckets, cached.get("universe_count", 0), cached.get("updated_at")


def get_today_highlights(limit: int = 5) -> TodayHighlightsResponse:
    """Return today's top overall-score stocks and highest historical hit-rate stocks."""
    kospi_cache = get_market_cache_for_exchange("KOSPI")
    kosdaq_cache = get_market_cache_for_exchange("KOSDAQ")
    rep_cache = get_market_scan_cache()

    listing = get_krx_listing()
    popular_stocks = listing[:8]

    all_snaps: List[dict] = []
    tech_names: Dict[str, str] = {}
    updated_at: Optional[str] = None

    for c in (kospi_cache, kosdaq_cache, rep_cache):
        if not c:
            continue
        if updated_at is None and c.get("updated_at"):
            updated_at = c.get("updated_at")
        for r in c.get("technique_reliability", []) or c.get("tech_meta", []):
            if r.get("id") and r.get("name"):
                tech_names[r["id"]] = r["name"]

    seen_codes: set[str] = set()
    for c in (kospi_cache, kosdaq_cache):
        if not c:
            continue
        for s in c.get("stock_snapshots", []):
            code = s.get("code")
            if code and code not in seen_codes:
                seen_codes.add(code)
                all_snaps.append(s)

    if not all_snaps and rep_cache:
        for s in rep_cache.get("stock_snapshots", []):
            code = s.get("code")
            if code and code not in seen_codes:
                seen_codes.add(code)
                all_snaps.append(s)

    def _best_tech_for_snap(snap: dict) -> tuple[Optional[str], Optional[float], Optional[int], Optional[int]]:
        best_tid = None
        best_score = -1.0
        best_rate = None
        best_hit = None
        best_tot = None
        for tid, p in snap.get("tech_perf", {}).items():
            h_cnt, tot = int(p[0]), int(p[1])
            if tot < 5:
                continue
            rel = (h_cnt + 3.0) / (tot + 6.0)
            if rel > best_score:
                best_score = rel
                best_tid = tid
                best_rate = round((h_cnt / tot) * 100.0, 1)
                best_hit = h_cnt
                best_tot = tot
        return (tech_names.get(best_tid, best_tid) if best_tid else None), best_rate, best_hit, best_tot

    top_overall_raw = sorted(
        all_snaps,
        key=lambda s: float(s.get("overall_score") or 0.0),
        reverse=True,
    )[:limit]

    top_overall: List[TodayHighlightStock] = []
    for idx, s in enumerate(top_overall_raw):
        b_name, b_rate, b_hit, b_tot = _best_tech_for_snap(s)
        top_overall.append(
            TodayHighlightStock(
                rank=idx + 1,
                code=s["code"],
                name=s["name"],
                market=s["market"],
                close=float(s.get("close") or 0.0),
                overall_score=float(s.get("overall_score") or 50.0),
                hit_rate=b_rate,
                hit_count=b_hit,
                total_judged=b_tot,
                best_tech_name=b_name,
                best_tech_rate=b_rate,
            )
        )

    hit_candidates = []
    for s in all_snaps:
        b_name, b_rate, b_hit, b_tot = _best_tech_for_snap(s)
        if b_hit is not None and b_tot is not None and b_tot >= 6:
            hit_candidates.append((s, b_name, b_rate or 0.0, b_hit, b_tot))

    hit_candidates.sort(
        key=lambda row: (row[3], row[2], float(row[0].get("overall_score") or 0.0)),
        reverse=True,
    )

    top_hit: List[TodayHighlightStock] = []
    for idx, (s, b_name, b_rate, b_hit, b_tot) in enumerate(hit_candidates[:limit]):
        top_hit.append(
            TodayHighlightStock(
                rank=idx + 1,
                code=s["code"],
                name=s["name"],
                market=s["market"],
                close=float(s.get("close") or 0.0),
                overall_score=float(s.get("overall_score") or 50.0),
                hit_rate=b_rate,
                hit_count=b_hit,
                total_judged=b_tot,
                best_tech_name=b_name,
                best_tech_rate=b_rate,
            )
        )

    return TodayHighlightsResponse(
        updated_at=updated_at,
        kospi_count=int(kospi_cache.get("universe_count", 0)) if kospi_cache else 0,
        kosdaq_count=int(kosdaq_cache.get("universe_count", 0)) if kosdaq_cache else 0,
        top_overall_stocks=top_overall,
        top_hit_stocks=top_hit,
        popular_stocks=popular_stocks,
    )
