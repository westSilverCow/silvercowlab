"use client";

import { useEffect, useRef, useState } from "react";
import {
  CandlestickSeries,
  ColorType,
  HistogramSeries,
  LineSeries,
  createChart,
  createSeriesMarkers,
  type IChartApi,
  type SeriesMarker,
  type Time,
} from "lightweight-charts";
import type { CandleBar, OverlayPoint, TechniqueResult } from "@/lib/api";

interface StockChartProps {
  candles: CandleBar[];
  overlays?: Record<string, OverlayPoint[]>;
  keyLevels?: Record<string, number>;
  showMA?: boolean;
  showBB?: boolean;
  showLevels?: boolean;
  focusedTech?: TechniqueResult | null;
  onClearFocus?: () => void;
}

const ZOOM_RANGES: { key: string; label: string; months: number | null }[] = [
  { key: "6m", label: "6개월", months: 6 },
  { key: "1y", label: "1년", months: 12 },
  { key: "3y", label: "3년", months: 36 },
  { key: "5y", label: "5년", months: 60 },
  { key: "10y", label: "10년", months: null },
];

export default function StockChart({
  candles,
  overlays,
  keyLevels,
  showMA = true,
  showBB = false,
  showLevels = true,
  focusedTech = null,
  onClearFocus,
}: StockChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const [activeZoom, setActiveZoom] = useState<string>("1y");

  const applyZoom = (chart: IChartApi, key: string) => {
    setActiveZoom(key);
    const spec = ZOOM_RANGES.find((r) => r.key === key);
    if (!spec || spec.months === null || candles.length === 0) {
      chart.timeScale().fitContent();
      return;
    }
    const lastDate = new Date(candles[candles.length - 1].time);
    const fromDate = new Date(lastDate);
    fromDate.setMonth(fromDate.getMonth() - spec.months);
    const fromStr = fromDate.toISOString().slice(0, 10);
    const firstValid =
      candles.find((c) => c.time >= fromStr)?.time || candles[0].time;
    chart.timeScale().setVisibleRange({
      from: firstValid,
      to: candles[candles.length - 1].time,
    });
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isMobile = container.clientWidth < 640;
    const chartHeight = isMobile ? 290 : 410;

    const chart = createChart(container, {
      layout: {
        background: { type: ColorType.Solid, color: "#ffffff" },
        textColor: "#475569",
        attributionLogo: false,
      },
      grid: {
        vertLines: { color: "#f1f5f9" },
        horzLines: { color: "#f1f5f9" },
      },
      width: container.clientWidth,
      height: chartHeight,
      timeScale: {
        borderColor: "#cbd5e1",
        timeVisible: true,
      },
      rightPriceScale: {
        borderColor: "#cbd5e1",
      },
    });
    chartRef.current = chart;

    // 한국 주식 관행: 상승 = 빨강(#ef4444), 하락 = 파랑(#2563eb)
    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: "#ef4444",
      downColor: "#2563eb",
      borderUpColor: "#ef4444",
      borderDownColor: "#2563eb",
      wickUpColor: "#ef4444",
      wickDownColor: "#2563eb",
    });

    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: "volume" },
      priceScaleId: "",
    });
    volumeSeries.priceScale().applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
    });

    candleSeries.setData(
      candles.map((c) => ({
        time: c.time,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }))
    );

    const addLine = (
      pts: OverlayPoint[] | undefined,
      color: string,
      width: 1 | 2 | 3 = 2,
      lineStyle: 0 | 1 | 2 | 3 = 0
    ) => {
      if (!pts || pts.length === 0) return;
      const s = chart.addSeries(LineSeries, {
        color,
        lineWidth: width,
        lineStyle,
        priceLineVisible: false,
        lastValueVisible: false,
      });
      s.setData(pts);
    };

    const addHLine = (
      price: unknown,
      color: string,
      title: string,
      lineStyle: 0 | 1 | 2 | 3 = 2
    ) => {
      if (typeof price !== "number" || !Number.isFinite(price) || price <= 0)
        return;
      candleSeries.createPriceLine({
        price,
        color,
        lineWidth: 1,
        lineStyle,
        axisLabelVisible: true,
        title,
      });
    };

    if (showLevels && keyLevels && !focusedTech) {
      addHLine(keyLevels.resistance, "#e11d48", "저항선", 2);
      addHLine(keyLevels.poc, "#d97706", "최대매물대", 3);
      addHLine(keyLevels.support, "#059669", "지지선", 2);
    }

    if (showMA && !focusedTech) {
      addLine(overlays?.sma20, "#f59e0b", 2, 0);
      addLine(overlays?.sma60, "#9333ea", 2, 0);
    }

    if (showBB && !focusedTech) {
      addLine(overlays?.bb_upper, "#0284c7", 1, 2);
      addLine(overlays?.bb_lower, "#0284c7", 1, 2);
    }

    if (focusedTech) {
      const m = focusedTech.metrics || {};
      const id = focusedTech.id;

      if (id === "trend_sma_ema" || id === "trend_ma_cross") {
        addLine(overlays?.sma5, "#06b6d4", 1, 0);
        addLine(overlays?.sma20, "#f59e0b", 2, 0);
        addLine(overlays?.sma60, "#9333ea", 2, 0);
        addLine(overlays?.sma120, "#ec4899", 2, 2);
      } else if (id === "trend_ichimoku") {
        addLine(overlays?.ichi_span_a, "#10b981", 2, 0);
        addLine(overlays?.ichi_span_b, "#e11d48", 2, 0);
        addHLine(m.cloud_top, "#10b981", "구름 상단", 2);
        addHLine(m.cloud_bottom, "#e11d48", "구름 하단", 2);
      } else if (id === "trend_supertrend") {
        addLine(overlays?.supertrend, "#0284c7", 2, 0);
        addHLine(m.supertrend_line, "#0284c7", "수퍼트렌드 선", 2);
      } else if (id === "trend_parabolic_sar") {
        addHLine(m.sar_price, "#d97706", "SAR 기준가", 2);
      } else if (id === "vol_bollinger") {
        addLine(overlays?.sma20, "#f59e0b", 1, 0);
        addLine(overlays?.bb_upper, "#0284c7", 2, 2);
        addLine(overlays?.bb_lower, "#0284c7", 2, 2);
      } else if (id === "vol_keltner") {
        addLine(overlays?.kc_upper, "#0891b2", 2, 0);
        addLine(overlays?.kc_lower, "#0891b2", 2, 0);
        addLine(overlays?.bb_upper, "#f59e0b", 1, 2);
        addLine(overlays?.bb_lower, "#f59e0b", 1, 2);
      } else if (id === "vol_vwap") {
        addLine(overlays?.vwap20, "#d97706", 2, 0);
        addHLine(m.vwap20, "#d97706", "20봉 VWAP", 2);
      } else if (id === "struct_fibonacci") {
        addHLine(m.fib_high, "#e11d48", "고점(0%)", 2);
        addHLine(m.fib_382, "#d97706", "38.2%", 2);
        addHLine(m.fib_500, "#0284c7", "50.0%", 2);
        addHLine(m.fib_618, "#059669", "61.8%", 2);
      } else if (id === "struct_volume_profile") {
        addHLine(m.value_area_high, "#e11d48", "매물상단", 2);
        addHLine(m.poc_price, "#d97706", "최대매물대", 0);
        addHLine(m.value_area_low, "#059669", "매물하단", 2);
      } else if (id === "struct_support_resistance" || id === "struct_dow") {
        addHLine(m.nearest_resistance ?? m.last_swing_high, "#e11d48", "저항·고점", 2);
        addHLine(m.nearest_support ?? m.last_swing_low, "#059669", "지지·저점", 2);
      } else if (id === "struct_wyckoff") {
        addHLine(m.box_high, "#e11d48", "박스 상단", 2);
        addHLine(m.box_low, "#059669", "박스 하단", 2);
      } else if (id === "struct_gann") {
        addHLine(m.gann_1x1_ref, "#d97706", "갠 1x1선", 2);
      } else {
        addHLine(m.neckline, "#d97706", "목선", 0);
        addHLine(m.pivot_buy, "#d97706", "돌파기준", 0);
        addHLine(
          m.upper_line ??
            m.flat_resistance ??
            m.falling_resistance ??
            m.box_high ??
            m.flag_high ??
            m.left_rim,
          "#e11d48",
          "상단경계",
          2
        );
        addHLine(
          m.lower_line ??
            m.rising_support ??
            m.flat_support ??
            m.box_low ??
            m.handle_low,
          "#059669",
          "하단경계",
          2
        );
        addHLine(m.gap_support, "#059669", "갭지지", 2);
        addHLine(m.gap_resistance, "#e11d48", "갭저항", 2);
      }

      const dt = typeof m.date === "string" ? m.date : null;
      if (dt && candles.some((c) => c.time === dt)) {
        const isBull = focusedTech.status === "bullish";
        const marker: SeriesMarker<Time> = {
          time: dt as Time,
          position: isBull ? "belowBar" : "aboveBar",
          color: isBull ? "#e11d48" : "#2563eb",
          shape: isBull ? "arrowUp" : "arrowDown",
          text: String(m.pattern || focusedTech.name.split("(")[0].trim()),
        };
        createSeriesMarkers(candleSeries, [marker]);
      }
    }

    volumeSeries.setData(
      candles.map((c) => ({
        time: c.time,
        value: c.volume,
        color:
          c.close >= c.open
            ? "rgba(239, 68, 68, 0.25)"
            : "rgba(37, 99, 235, 0.25)",
      }))
    );

    if (focusedTech && typeof focusedTech.metrics?.date === "string") {
      applyZoom(chart, "6m");
    } else {
      applyZoom(chart, activeZoom);
    }

    const handleResize = () => {
      if (containerRef.current) {
        const mob = containerRef.current.clientWidth < 640;
        chart.applyOptions({
          width: containerRef.current.clientWidth,
          height: mob ? 290 : 410,
        });
      }
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chart.remove();
      chartRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candles, overlays, keyLevels, showMA, showBB, showLevels, focusedTech]);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="text-slate-500">
          {candles.length.toLocaleString("ko-KR")}개 봉 (최대 10년)
        </span>
        <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200 overflow-x-auto max-w-full">
          {ZOOM_RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => chartRef.current && applyZoom(chartRef.current, r.key)}
              className={`px-2.5 py-1 rounded-md whitespace-nowrap transition ${
                activeZoom === r.key
                  ? "bg-amber-500 text-white font-bold shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={containerRef}
        className="w-full rounded-xl overflow-hidden border border-slate-200 bg-white"
      />

      {focusedTech && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-amber-800">
                📈 차트 집중 보기: {focusedTech.name}
              </span>
              <span className="font-mono font-bold px-2 py-0.5 rounded bg-white border border-amber-200 text-slate-800">
                {focusedTech.score !== null ? `${focusedTech.score.toFixed(0)}점` : "미감지"} · {focusedTech.signal_label}
              </span>
            </div>
            <p className="text-slate-800 leading-relaxed">
              <strong className="text-amber-800">이 점수인 이유:</strong>{" "}
              {focusedTech.summary_easy}
            </p>
            <p className="text-[11px] text-slate-600">
              ▲ <strong>더 높아지려면:</strong> {focusedTech.up_condition}
            </p>
          </div>
          {onClearFocus && (
            <button
              type="button"
              onClick={onClearFocus}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 shrink-0"
            >
              기본 차트로 돌아가기
            </button>
          )}
        </div>
      )}
    </div>
  );
}
