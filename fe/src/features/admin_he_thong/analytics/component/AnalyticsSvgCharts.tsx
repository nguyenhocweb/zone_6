"use client";

import React, { useState } from "react";
import type {
  BranchComparisonItem,
  BreakdownItem,
  DailyRevenuePoint,
} from "../type/analytics.type";

const formatCompactVnd = (val: number): string => {
  if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(1)}B`;
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `${Math.round(val / 1_000)}K`;
  return `${val}`;
};

export const RevenueAreaChart: React.FC<{ data: DailyRevenuePoint[] }> = ({ data }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 680;
  const h = 230;
  const padL = 52;
  const padR = 16;
  const padT = 18;
  const padB = 34;

  const maxRev = Math.max(100000, ...data.map((d) => d.revenue));
  const chartW = w - padL - padR;
  const chartH = h - padT - padB;

  const points = data.map((d, idx) => {
    const x =
      data.length <= 1 ? padL + chartW / 2 : padL + (idx / (data.length - 1)) * chartW;
    const y = padT + chartH - (d.revenue / maxRev) * chartH;
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padT + chartH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + chartH).toFixed(1)} Z`
      : "";

  const labelStep = Math.max(1, Math.ceil(data.length / 7));
  const activePoint = hoverIdx !== null ? points[hoverIdx] : null;

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-56 overflow-visible">
        <defs>
          <linearGradient id="revAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d4af37" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#d4af37" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padT + chartH * (1 - ratio);
          return (
            <g key={ratio}>
              <line
                x1={padL}
                y1={y}
                x2={w - padR}
                y2={y}
                className="stroke-stone-200 dark:stroke-stone-800"
                strokeDasharray="4 4"
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-stone-400 dark:fill-stone-500 text-[10px] font-mono"
              >
                {formatCompactVnd(Math.round(maxRev * ratio))}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#revAreaGrad)" />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="#d4af37"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {points.map((p, idx) => (
          <g key={p.date}>
            {idx % labelStep === 0 && (
              <text
                x={p.x}
                y={h - 10}
                textAnchor="middle"
                className="fill-stone-400 dark:fill-stone-500 text-[10px] font-mono"
              >
                {p.label}
              </text>
            )}
            <circle
              cx={p.x}
              cy={p.y}
              r={hoverIdx === idx ? 5 : 2.5}
              className={
                hoverIdx === idx
                  ? "fill-amber-600 dark:fill-[#d4af37] stroke-white dark:stroke-stone-900"
                  : "fill-amber-500/80 dark:fill-[#d4af37]/80"
              }
              strokeWidth={hoverIdx === idx ? 2 : 0}
            />
            <rect
              x={p.x - Math.max(8, chartW / Math.max(1, data.length) / 2)}
              y={padT}
              width={Math.max(16, chartW / Math.max(1, data.length))}
              height={chartH}
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
            />
          </g>
        ))}
      </svg>

      {activePoint && (
        <div className="mt-2 px-3 py-2 rounded-xl bg-stone-50 dark:bg-[#25221e] border border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-stone-800 dark:text-stone-200">
            Ngày {activePoint.label} ({activePoint.orders} đơn hoàn tất)
          </span>
          <div className="flex items-center gap-3 font-mono">
            <span className="text-amber-700 dark:text-[#d4af37] font-bold">
              Tổng: {activePoint.revenue.toLocaleString("vi-VN")} đ
            </span>
            <span className="text-emerald-600 dark:text-emerald-400 text-[11px]">
              QR: {formatCompactVnd(activePoint.vietqrRevenue)}
            </span>
            <span className="text-sky-600 dark:text-sky-400 text-[11px]">
              TM: {formatCompactVnd(activePoint.cashRevenue)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export const BranchBarChart: React.FC<{ data: BranchComparisonItem[] }> = ({ data }) => {
  const maxRev = Math.max(100000, ...data.map((b) => b.revenue));

  if (data.length === 0) {
    return (
      <div className="h-52 flex items-center justify-center text-xs text-stone-400">
        Chưa có dữ liệu chi nhánh.
      </div>
    );
  }

  return (
    <div className="space-y-3.5 pt-2">
      {data.map((branch) => {
        const widthPct = Math.max(4, Math.round((branch.revenue / maxRev) * 100));
        return (
          <div key={branch.storeId} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-stone-800 dark:text-stone-200 truncate">
                {branch.storeName}{" "}
                <span className="text-[10px] font-mono text-stone-400">({branch.storeCode})</span>
              </span>
              <span className="font-mono font-bold text-amber-700 dark:text-[#d4af37] shrink-0">
                {branch.revenue.toLocaleString("vi-VN")} đ ({branch.orders} đơn)
              </span>
            </div>
            <div className="w-full h-3 rounded-full bg-stone-100 dark:bg-[#25221e] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-400 dark:from-[#b89225] dark:to-[#d4af37] transition-all duration-500"
                style={{ width: `${widthPct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

const DONUT_COLORS = ["#d4af37", "#10b981", "#38bdf8", "#a855f7"];

export const DonutBreakdownChart: React.FC<{
  items: BreakdownItem[];
  centerLabel: string;
}> = ({ items, centerLabel }) => {
  const total = items.reduce((sum, i) => sum + i.revenue, 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const segments = items.map((item, idx) => {
    const ratio = total > 0 ? item.revenue / total : 0;
    const dash = ratio * circumference;
    const seg = {
      ...item,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
      dashArray: `${dash} ${circumference - dash}`,
      dashOffset: -offset,
    };
    offset += dash;
    return seg;
  });

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            strokeWidth="18"
            className="stroke-stone-100 dark:stroke-[#25221e]"
          />
          {total > 0 &&
            segments.map((seg) => (
              <circle
                key={seg.label}
                cx="70"
                cy="70"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="18"
                strokeDasharray={seg.dashArray}
                strokeDashoffset={seg.dashOffset}
              />
            ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
          <span className="text-[10px] text-stone-400">{centerLabel}</span>
          <span className="text-xs font-mono font-bold text-stone-900 dark:text-stone-100">
            {formatCompactVnd(total)} đ
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2 text-xs">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: seg.color }}
              />
              <span className="text-stone-700 dark:text-stone-300 truncate">{seg.label}</span>
            </div>
            <div className="font-mono text-right shrink-0">
              <span className="font-bold text-stone-900 dark:text-stone-100">{seg.percent}%</span>
              <span className="text-[10px] text-stone-400 ml-1">({seg.count} đơn)</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
