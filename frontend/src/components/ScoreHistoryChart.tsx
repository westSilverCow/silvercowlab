"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AreaSeries,
  ColorType,
  createChart,
  type IChartApi,
} from "lightweight-charts";
import type { ScoreHistoryPoint, Timeframe, TradingStyle } from "@/lib/api";

interface ScoreHistoryChartProps {
  history: ScoreHistoryPoint[];
  style: TradingStyle;
  timeframe?: Timeframe;
}

function getScoreByStyle(pt: ScoreHistoryPoint, style: TradingStyle): number {
  if (style === "scalp") return pt.scalp_score;
  if (style === "swing") return pt.swing_score;
  if (style === "long") return pt.long_score;
  return pt.overall_score;
}

export default function ScoreHistoryChart({
  history,
  style,
  timeframe = "D",
}: ScoreHistoryChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const [hoveredTime, setHoveredTime] = useState<string | null>(null);

  const historyMap = useMemo(() => {
    const map = new Map<string, ScoreHistoryPoint>();
    history.forEach((pt) => map.set(pt.time, pt));
    return map;
  }, [history]);

  const defaultPoint = useMemo(() => {
    for (let i = history.length - 1; i >= 0; i--) {
      if (
        history[i].next_week_return_pct !== null &&
        history[i].next_week_return_pct !== undefined
      ) {
        return history[i];
      }
    }
    return history[history.length - 1] ?? null;
  }, [history]);

  const activePoint = hoveredTime
    ? historyMap.get(hoveredTime) ?? defaultPoint
    : defaultPoint;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || history.length === 0) return;

    const isMobile = container.clientWidth < 640;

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
      height: isMobile ? 175 : 210,
      timeScale: { borderColor: "#cbd5e1", timeVisible: true },
      rightPriceScale: { borderColor: "#cbd5e1" },
    });
    chartRef.current = chart;

    const areaSeries = chart.addSeries(AreaSeries, {
      lineColor: "#d97706",
      topColor: "rgba(245, 158, 11, 0.28)",
      bottomColor: "rgba(245, 158, 11, 0.02)",
      lineWidth: 2,
    });

    areaSeries.setData(
      history.map((pt) => ({
        time: pt.time,
        value: getScoreByStyle(pt, style),
      }))
    );

    areaSeries.createPriceLine({
      price: 80,
      color: "#e11d48",
      lineWidth: 1,
      lineStyle: 2,
      axisLabelVisible: true,
      title: "강세(80)",
    });
    areaSeries.createPriceLine({
      price: 40,
      color: "#0284c7",
      lineWidth: 1,
      lineStyle: 2,
      axisLabelVisible: true,
      title: "약세(40)",
    });

    chart.subscribeCrosshairMove((param) => {
      if (param.time && typeof param.time === "string") {
        setHoveredTime(param.time);
      } else {
        setHoveredTime(null);
      }
    });

    chart.timeScale().fitContent();

    const handleResize = () => {
      if (containerRef.current) {
        const mob = containerRef.current.clientWidth < 640;
        chart.applyOptions({
          width: containerRef.current.clientWidth,
          height: mob ? 175 : 210,
        });
      }
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      chart.remove();
      chartRef.current = null;
    };
  }, [history, style]);

  const nextHorizonLabel = timeframe === "M" ? "그 다음 달" : "그 다음 주";

  return (
    <div className="space-y-2">
      {activePoint && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px]">
          <div className="flex flex-wrap items-center gap-2 text-slate-700">
            <span className="font-mono font-bold text-slate-900">
              {activePoint.time}
            </span>
            <span>
              당시 강도 지수{" "}
              <strong className="font-mono text-amber-700">
                {getScoreByStyle(activePoint, style).toFixed(1)}점
              </strong>
            </span>
            <span className="text-slate-500">
              (종가 {activePoint.close.toLocaleString("ko-KR")}원)
            </span>
          </div>
          {activePoint.next_week_return_pct !== null &&
          activePoint.next_week_return_pct !== undefined ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`font-mono font-bold px-2 py-0.5 rounded-full border ${
                  activePoint.next_week_return_pct > 0
                    ? "bg-rose-50 text-rose-700 border-rose-200"
                    : activePoint.next_week_return_pct < 0
                      ? "bg-sky-50 text-sky-700 border-sky-200"
                      : "bg-slate-100 text-slate-700 border-slate-200"
                }`}
              >
                {nextHorizonLabel}
                {activePoint.next_week_date
                  ? `(${activePoint.next_week_date.slice(5)})`
                  : ""}
                :{" "}
                {activePoint.next_week_return_pct > 0
                  ? `+${activePoint.next_week_return_pct.toFixed(2)}% 상승`
                  : activePoint.next_week_return_pct < 0
                    ? `${activePoint.next_week_return_pct.toFixed(2)}% 하락`
                    : "0.00% 보합"}
              </span>
              {activePoint.direction_match === "hit" && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold">
                  ⭕ 방향 일치
                </span>
              )}
              {activePoint.direction_match === "miss" && (
                <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 border border-slate-300 font-bold">
                  ❌ 반대 변동
                </span>
              )}
              {activePoint.direction_match === "neutral" && (
                <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200">
                  ➖ 중립(제외)
                </span>
              )}
            </div>
          ) : (
            <span className="text-slate-400 font-medium">
              {nextHorizonLabel} 데이터 집계 전 (최신 시점)
            </span>
          )}
        </div>
      )}
      <div
        ref={containerRef}
        className="w-full rounded-xl overflow-hidden border border-slate-200 bg-white"
      />
    </div>
  );
}
