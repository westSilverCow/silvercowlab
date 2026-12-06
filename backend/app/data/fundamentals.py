from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
import re
from typing import Any, Dict, List, Optional, Tuple
from zoneinfo import ZoneInfo

from bs4 import BeautifulSoup
import requests

from app.data.cache import get_cached_fundamentals, set_cached_fundamentals
from app.models.schemas import (
    FinancialPeriodColumn,
    FinancialRowItem,
    FundamentalsResponse,
    PeerCompanyItem,
    ShareholderItem,
    StockInfo,
)

FUNDAMENTALS_CACHE_TTL_SEC = 43200  # 12 hours
_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
    ),
    "Referer": "https://m.stock.naver.com/",
}

_ROW_UNIT_MAP: Dict[str, str] = {
    "매출액": "억원",
    "영업이익": "억원",
    "당기순이익": "억원",
    "지배주주순이익": "억원",
    "비지배주주순이익": "억원",
    "영업이익률": "%",
    "순이익률": "%",
    "ROE": "%",
    "부채비율": "%",
    "당좌비율": "%",
    "유보율": "%",
    "EPS": "원",
    "PER": "배",
    "BPS": "원",
    "PBR": "배",
    "주당배당금": "원",
}

_WANTED_ROWS = [
    "매출액",
    "영업이익",
    "당기순이익",
    "영업이익률",
    "순이익률",
    "ROE",
    "부채비율",
    "당좌비율",
    "유보율",
    "EPS",
    "PER",
    "BPS",
    "PBR",
    "주당배당금",
]


def _josa_eun_neun(word: str) -> str:
    if not word:
        return "은(는)"
    last = word[-1]
    code = ord(last)
    if 0xAC00 <= code <= 0xD7A3:
        return "은" if (code - 0xAC00) % 28 != 0 else "는"
    return "은(는)"


def _parse_number(raw: Any) -> Optional[float]:
    if raw is None:
        return None
    if isinstance(raw, (int, float)):
        return float(raw)
    s = str(raw).strip()
    if not s or s in ("-", "N/A", "nan", "NaN", "None", "적자지속", "완전잠식"):
        return None
    cleaned = re.sub(r"[^0-9.\-]", "", s.replace(",", ""))
    if not cleaned or cleaned in ("-", ".", "-."):
        return None
    try:
        return float(cleaned)
    except ValueError:
        return None


def _fetch_naver_json(code: str, path: str) -> Optional[dict[str, Any]]:
    url = f"https://m.stock.naver.com/api/stock/{code}/{path}"
    try:
        res = requests.get(url, headers=_HEADERS, timeout=7)
        if res.ok:
            return res.json()
    except Exception:
        return None
    return None


def _fetch_shareholders(code: str) -> List[ShareholderItem]:
    url = f"https://navercomp.wisereport.co.kr/v2/company/c1010001.aspx?cmp_cd={code}"
    try:
        res = requests.get(url, headers=_HEADERS, timeout=7)
        if not res.ok:
            return []
        soup = BeautifulSoup(res.text, "lxml")
        for tbl in soup.select("table"):
            txt = tbl.get_text(" ", strip=True)
            if "주요주주" not in txt or "보유주식수" not in txt:
                continue
            items: List[ShareholderItem] = []
            for tr in tbl.select("tr"):
                tds = tr.select("td")
                if len(tds) < 3:
                    continue
                name_raw = tds[0].get("title") or tds[0].get_text(" ", strip=True)
                name = re.sub(r"\s+", " ", str(name_raw)).strip()
                shares_num = _parse_number(tds[1].get_text(" ", strip=True))
                ratio_num = _parse_number(tds[2].get_text(" ", strip=True))
                if not name or ratio_num is None or ratio_num <= 0:
                    continue
                items.append(
                    ShareholderItem(
                        name=name,
                        shares=int(round(shares_num)) if shares_num is not None else None,
                        ratio=round(float(ratio_num), 2),
                    )
                )
            if items:
                return items[:6]
    except Exception:
        return []
    return []


def _build_ownership_summary(
    stock_name: str,
    shareholders: List[ShareholderItem],
    foreign_rate: Optional[str],
) -> Optional[str]:
    if not shareholders and not foreign_rate:
        return None
    top_ratio = shareholders[0].ratio if shareholders else None
    total_major = round(sum(s.ratio for s in shareholders), 1) if shareholders else 0.0
    parts: List[str] = []
    if shareholders:
        first = shareholders[0]
        if first.ratio >= 40:
            parts.append(
                f"1대 주주({first.name}) 지분이 {first.ratio:.1f}%로 지배력이 매우 안정적인 편이에요"
            )
        elif first.ratio >= 20:
            parts.append(
                f"1대 주주({first.name})가 {first.ratio:.1f}%를 보유하고 있어 비교적 안정적인 지분 구조예요"
            )
        else:
            parts.append(
                f"1대 주주({first.name}) 지분이 {first.ratio:.1f}%로, 다양한 기관·주주가 지분을 나누어 가진 구조예요"
            )
    if total_major > 0:
        free_float = max(0.0, round(100.0 - total_major, 1))
        parts.append(
            f"주요 주주 합계 {total_major:.1f}% 외 약 {free_float:.1f}%는 시장에서 거래되는 유통·일반 지분이에요"
        )
    if foreign_rate:
        parts.append(f"외국인 지분율은 {foreign_rate}입니다")
    return ". ".join(parts) + "." if parts else None


def _parse_finance_table(
    payload: Optional[dict[str, Any]],
) -> Tuple[List[FinancialPeriodColumn], List[FinancialRowItem]]:
    if not payload:
        return [], []
    fi = payload.get("financeInfo") or {}
    raw_cols = fi.get("trTitleList") or []
    raw_rows = fi.get("rowList") or []

    periods: List[FinancialPeriodColumn] = []
    for col in raw_cols:
        key = str(col.get("key") or "").strip()
        title = str(col.get("title") or key).strip().rstrip(".")
        if not key:
            continue
        periods.append(
            FinancialPeriodColumn(
                key=key,
                title=title,
                is_consensus=str(col.get("isConsensus") or "N").upper() == "Y",
            )
        )

    by_title = {r.get("title"): r for r in raw_rows if r.get("title")}
    rows: List[FinancialRowItem] = []
    for label in _WANTED_ROWS:
        row_obj = by_title.get(label)
        if not row_obj:
            continue
        cols_dict = row_obj.get("columns") or {}
        vals: Dict[str, Optional[float]] = {}
        has_any = False
        for p in periods:
            cell = cols_dict.get(p.key) or {}
            num = _parse_number(cell.get("value"))
            vals[p.key] = num
            if num is not None:
                has_any = True
        if has_any:
            rows.append(
                FinancialRowItem(
                    label=label,
                    unit=_ROW_UNIT_MAP.get(label, ""),
                    values=vals,
                )
            )

    return periods, rows


def _latest_actual_value(
    periods: List[FinancialPeriodColumn],
    rows: List[FinancialRowItem],
    label: str,
) -> Optional[float]:
    target = next((r for r in rows if r.label == label), None)
    if not target:
        return None
    actual_keys = [p.key for p in periods if not p.is_consensus]
    search_keys = list(reversed(actual_keys)) + [
        p.key for p in reversed(periods) if p.is_consensus
    ]
    for k in search_keys:
        v = target.values.get(k)
        if v is not None:
            return v
    return None


def _build_beginner_health(
    stock_name: str,
    per: Optional[float],
    pbr: Optional[float],
    roe: Optional[float],
    debt_ratio: Optional[float],
    op_margin: Optional[float],
    latest_op_profit: Optional[float],
    latest_net_income: Optional[float],
    dividend_yield: Optional[float],
    has_financials: bool,
) -> Tuple[int, str, str, List[str]]:
    if not has_financials:
        return (
            50,
            "공시·재무 미제공",
            f"{stock_name}{_josa_eun_neun(stock_name)} ETF·스팩 또는 최근 재무 공시 데이터가 충분하지 않은 종목이에요. 가격 차트와 거래량 위주로 살펴보세요.",
            [
                "ETF나 신규 상장 종목은 일반 제조·IT 기업처럼 매출/영업이익 표가 제공되지 않을 수 있습니다.",
            ],
        )

    score = 50
    tips: List[str] = []

    # 1. Profitability
    if latest_op_profit is not None:
        if latest_op_profit > 0 and (latest_net_income is None or latest_net_income > 0):
            score += 12
        elif latest_op_profit > 0:
            score += 5
        else:
            score -= 14
            tips.append(
                "영업이익이 적자 상태예요. 흑자 전환 여부와 현금 버티는 힘(유보율·부채비율)을 꼭 확인하세요."
            )

    if op_margin is not None:
        if op_margin >= 15:
            score += 8
            tips.append(
                f"영업이익률 {op_margin:.1f}%로, 100원어치 팔아 {op_margin:.1f}원을 남기는 알짜 본업 수익성을 보이고 있어요."
            )
        elif op_margin >= 5:
            score += 4
        elif op_margin < 0:
            score -= 6

    # 2. Capital Efficiency (ROE)
    if roe is not None:
        if roe >= 15:
            score += 10
            tips.append(
                f"ROE가 {roe:.1f}%로 높은 편이에요. 회사 자기 돈으로 이익을 빠르게 불리고 있다는 신호입니다."
            )
        elif roe >= 8:
            score += 5
        elif roe < 0:
            score -= 8

    # 3. Debt Safety
    if debt_ratio is not None:
        if debt_ratio <= 60:
            score += 12
            tips.append(
                f"부채비율이 {debt_ratio:.1f}%로 100% 아래라 빚 부담이 아주 적은 탄탄한 재무 구조예요."
            )
        elif debt_ratio <= 120:
            score += 6
        elif debt_ratio <= 200:
            score -= 2
        else:
            score -= 12
            tips.append(
                f"부채비율이 {debt_ratio:.1f}%로 높은 편이에요. 금리 변화나 이자 부담에 민감할 수 있어 주의가 필요합니다."
            )

    # 4. Valuation & Dividend
    if per is not None and per > 0:
        if per <= 12:
            score += 6
            tips.append(
                f"PER이 {per:.1f}배로, 현재 이익 수준이 유지되면 약 {per:.0f}년 만에 시가총액만큼 번다는 뜻이에요(비교적 부담이 적은 편)."
            )
        elif per >= 40:
            score -= 4
            tips.append(
                f"PER이 {per:.1f}배로 미래 성장 기대감이 주가에 크게 반영되어 있어요. 실적이 기대만큼 안 나오면 변동이 클 수 있습니다."
            )

    if pbr is not None and pbr > 0 and pbr < 1.0:
        score += 4
        tips.append(
            f"PBR이 {pbr:.2f}배(1배 미만)로 회사 순자산 가치보다 주가가 낮게 거래되고 있어요(성장 둔화 때문인지 실적 추이와 함께 보세요)."
        )

    if dividend_yield is not None and dividend_yield >= 2.5:
        score += 4
        tips.append(
            f"배당수익률이 연 {dividend_yield:.2f}% 수준으로, 주가 흐름 외에 배당 매력도 함께 체크할 수 있어요."
        )

    score = max(15, min(95, int(round(score))))
    if score >= 75:
        label = "탄탄 · 우량 재무"
    elif score >= 58:
        label = "양호 · 무난한 편"
    elif score >= 42:
        label = "보통 · 항목별 체크"
    else:
        label = "주의 · 적자/부채 확인"

    parts: List[str] = []
    if latest_op_profit is not None:
        parts.append("최근 연간 영업이익이 흑자" if latest_op_profit > 0 else "최근 연간 영업이익이 적자")
    if debt_ratio is not None:
        if debt_ratio <= 100:
            parts.append(f"부채비율({debt_ratio:.1f}%)이 100% 아래로 안정적")
        elif debt_ratio > 200:
            parts.append(f"부채비율({debt_ratio:.1f}%)은 다소 높은 편")
        else:
            parts.append(f"부채비율은 {debt_ratio:.1f}% 수준")
    if roe is not None:
        parts.append(f"ROE {roe:.1f}%")

    verdict = (
        f"{stock_name}{_josa_eun_neun(stock_name)} " + ", ".join(parts) + "인 상태예요."
        if parts
        else f"{stock_name}의 최신 재무 수치를 아래 표에서 확인해 보세요."
    )
    return score, label, verdict, tips[:4]


def fetch_company_fundamentals(
    stock: StockInfo,
    force_refresh: bool = False,
) -> FundamentalsResponse:
    """Fetch corporate profile, valuation multiples, peers, and annual/quarterly financials."""
    code = stock.code.strip().zfill(6)
    if not force_refresh:
        cached = get_cached_fundamentals(code, FUNDAMENTALS_CACHE_TTL_SEC)
        if cached is not None:
            cached["cached"] = True
            return FundamentalsResponse(**cached)

    with ThreadPoolExecutor(max_workers=4) as pool:
        f_int = pool.submit(_fetch_naver_json, code, "integration")
        f_ann = pool.submit(_fetch_naver_json, code, "finance/annual")
        f_qtr = pool.submit(_fetch_naver_json, code, "finance/quarter")
        f_sh = pool.submit(_fetch_shareholders, code)
        integration = f_int.result()
        annual_raw = f_ann.result()
        quarter_raw = f_qtr.result()
        shareholders = f_sh.result()

    info_map: Dict[str, str] = {}
    if integration:
        for item in integration.get("totalInfos") or []:
            c = item.get("code")
            v = item.get("value")
            if c and v is not None:
                info_map[str(c)] = str(v)

    market_cap_text = info_map.get("marketValue")
    foreign_rate = info_map.get("foreignRate")
    high_52w = _parse_number(info_map.get("highPriceOf52Weeks"))
    low_52w = _parse_number(info_map.get("lowPriceOf52Weeks"))
    per = _parse_number(info_map.get("per"))
    cns_per = _parse_number(info_map.get("cnsPer"))
    pbr = _parse_number(info_map.get("pbr"))
    eps = _parse_number(info_map.get("eps"))
    bps = _parse_number(info_map.get("bps"))
    dividend_yield = _parse_number(info_map.get("dividendYieldRatio"))
    dividend_per_share = _parse_number(info_map.get("dividend"))

    annual_periods, annual_rows = _parse_finance_table(annual_raw)
    quarter_periods, quarter_rows = _parse_finance_table(quarter_raw)

    summary_lines: List[str] = []
    corp_sum = (annual_raw or quarter_raw or {}).get("corporationSummary") or {}
    for k in ("comment1", "comment2", "comment3"):
        txt = str(corp_sum.get(k) or "").strip()
        if txt:
            summary_lines.append(txt)

    roe = _latest_actual_value(annual_periods, annual_rows, "ROE")
    debt_ratio = _latest_actual_value(annual_periods, annual_rows, "부채비율")
    reserve_ratio = _latest_actual_value(annual_periods, annual_rows, "유보율")
    operating_margin = _latest_actual_value(annual_periods, annual_rows, "영업이익률")
    latest_op_profit = _latest_actual_value(annual_periods, annual_rows, "영업이익")
    latest_net_income = _latest_actual_value(annual_periods, annual_rows, "당기순이익")

    if per is None:
        per = _latest_actual_value(annual_periods, annual_rows, "PER")
    if pbr is None:
        pbr = _latest_actual_value(annual_periods, annual_rows, "PBR")
    if eps is None:
        eps = _latest_actual_value(annual_periods, annual_rows, "EPS")
    if bps is None:
        bps = _latest_actual_value(annual_periods, annual_rows, "BPS")

    peers: List[PeerCompanyItem] = []
    if integration:
        for p_raw in integration.get("industryCompareInfo") or []:
            p_code = str(p_raw.get("itemCode") or "").strip()
            p_name = str(p_raw.get("stockName") or "").strip()
            if not p_code or not p_name or p_code == code:
                continue
            mkt_obj = p_raw.get("stockExchangeType") or {}
            mkt_name = str(mkt_obj.get("name") or "KRX")
            peers.append(
                PeerCompanyItem(
                    code=p_code,
                    name=p_name,
                    market=mkt_name,
                    close=_parse_number(p_raw.get("closePrice")),
                    change_ratio=_parse_number(p_raw.get("fluctuationsRatio")),
                )
            )
            if len(peers) >= 4:
                break

    has_financials = bool(annual_rows or quarter_rows or summary_lines or shareholders)
    ownership_summary = _build_ownership_summary(stock.name, shareholders, foreign_rate)
    h_score, h_label, h_verdict, h_tips = _build_beginner_health(
        stock_name=stock.name,
        per=per,
        pbr=pbr,
        roe=roe,
        debt_ratio=debt_ratio,
        op_margin=operating_margin,
        latest_op_profit=latest_op_profit,
        latest_net_income=latest_net_income,
        dividend_yield=dividend_yield,
        has_financials=has_financials,
    )

    now_str = datetime.now(ZoneInfo("Asia/Seoul")).strftime("%Y-%m-%d %H:%M")
    resp = FundamentalsResponse(
        stock=stock,
        has_financials=has_financials,
        market_cap_text=market_cap_text,
        foreign_rate=foreign_rate,
        high_52w=high_52w,
        low_52w=low_52w,
        current_price=stock.close,
        per=per,
        cns_per=cns_per,
        pbr=pbr,
        eps=eps,
        bps=bps,
        roe=roe,
        debt_ratio=debt_ratio,
        reserve_ratio=reserve_ratio,
        operating_margin=operating_margin,
        dividend_yield=dividend_yield,
        dividend_per_share=dividend_per_share,
        company_summary=summary_lines,
        shareholders=shareholders,
        ownership_summary=ownership_summary,
        beginner_health_score=h_score,
        beginner_health_label=h_label,
        beginner_verdict=h_verdict,
        beginner_tips=h_tips,
        annual_periods=annual_periods,
        annual_rows=annual_rows,
        quarter_periods=quarter_periods,
        quarter_rows=quarter_rows,
        peers=peers,
        updated_at=now_str,
        cached=False,
    )

    if has_financials or integration is not None:
        set_cached_fundamentals(code, resp.model_dump())

    return resp
