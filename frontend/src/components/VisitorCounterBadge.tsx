"use client";

import { useEffect, useState } from "react";
import { Users, X } from "lucide-react";
import { IS_STATIC_MODE, recordVisit, type VisitorStatsResponse } from "@/lib/api";

interface VisitorCounterBadgeProps {
  compact?: boolean;
}

export default function VisitorCounterBadge({
  compact = false,
}: VisitorCounterBadgeProps) {
  const [stats, setStats] = useState<VisitorStatsResponse | null>(null);
  const [openDetail, setOpenDetail] = useState(false);

  useEffect(() => {
    if (IS_STATIC_MODE) return;
    let active = true;
    async function track() {
      try {
        let cid = window.localStorage.getItem("sc_visitor_id");
        if (!cid) {
          cid = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
          window.localStorage.setItem("sc_visitor_id", cid);
        }
        const res = await recordVisit(cid);
        if (active) setStats(res);
      } catch {
        // Ignore transient analytics error
      }
    }
    track();
    return () => {
      active = false;
    };
  }, []);

  if (IS_STATIC_MODE) {
    return null;
  }

  if (!stats) {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-800">
        <img
          src="/silvercow-visitor.jpg"
          alt="실버카우 방문자 안내"
          className="w-5 h-5 rounded-full object-cover object-top"
        />
        <span className="font-medium">방문자 집계 중...</span>
      </div>
    );
  }

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpenDetail((v) => !v)}
        className={`inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-amber-50 hover:border-emerald-400 transition shadow-2xs ${
          compact ? "px-2.5 py-1 text-[11px]" : "px-3.5 py-1.5 text-xs"
        }`}
        title="눌러서 최근 7일 방문자 추이 확인"
      >
        <div className="w-6 h-6 rounded-full bg-white p-0.5 ring-1 ring-emerald-300 overflow-hidden shrink-0">
          <img
            src="/silvercow-visitor.jpg"
            alt="인사하는 실버카우"
            className="w-full h-full object-cover object-top rounded-full"
          />
        </div>
        <span className="text-slate-700 font-medium whitespace-nowrap">
          오늘{" "}
          <strong className="font-mono text-emerald-700">
            {stats.today_visitors.toLocaleString("ko-KR")}
          </strong>
          명 · 누적{" "}
          <strong className="font-mono text-amber-700">
            {stats.total_visitors.toLocaleString("ko-KR")}
          </strong>
          명
        </span>
      </button>

      {openDetail && (
        <div className="fixed sm:absolute inset-x-3 sm:inset-x-auto sm:left-0 bottom-4 sm:bottom-full sm:mb-2 sm:w-72 z-50 bg-white border border-emerald-200 rounded-2xl p-4 shadow-xl space-y-3 text-left">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <img
                src="/silvercow-visitor.jpg"
                alt="실버카우 방문자"
                className="w-9 h-9 rounded-full object-cover object-top ring-2 ring-emerald-200"
              />
              <div>
                <div className="text-xs font-bold text-slate-900 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-emerald-600" />
                  실버카우 방문자 현황
                </div>
                <div className="text-[10px] text-slate-500">
                  조회수 오늘 {stats.today_pageviews.toLocaleString("ko-KR")}회 · 누적{" "}
                  {stats.total_pageviews.toLocaleString("ko-KR")}회
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpenDetail(false)}
              className="text-slate-400 hover:text-slate-700 p-1"
              aria-label="닫기"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-slate-700">
              최근 7일 방문자 추이
            </div>
            <div className="space-y-1">
              {(() => {
                const maxV = Math.max(
                  1,
                  ...stats.recent_7_days.map((d) => d.visitors)
                );
                return stats.recent_7_days.map((d) => (
                  <div
                    key={d.date}
                    className="flex items-center gap-2 text-[10px] font-mono"
                  >
                    <span className="text-slate-500 w-12 shrink-0">
                      {d.date.slice(5)}
                    </span>
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{
                          width: `${Math.max(4, Math.round((d.visitors / maxV) * 100))}%`,
                        }}
                      />
                    </div>
                    <span className="text-slate-800 font-bold w-8 text-right">
                      {d.visitors}명
                    </span>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
