"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { ColorKey } from "@/lib/api";
import { SEGMENT_COLORS } from "@/lib/project-data";

const ORDER: ColorKey[] = ["Green", "Yellow", "Brown", "Other"];

export function ColorBreakdown({
  percentages,
  counts,
  compact = false,
}: {
  percentages: Record<ColorKey, number>;
  counts?: Record<ColorKey, number> | null;
  compact?: boolean;
}) {
  const visibleKeys = ORDER.filter((key) => percentages[key] > 0);

const data = visibleKeys.map((key) => ({
  key,
  value: percentages[key],
}));

  return (
    <div className={`grid items-center gap-6 ${compact ? "grid-cols-[7rem_1fr]" : "grid-cols-1 sm:grid-cols-[9.5rem_1fr]"}`}>
      <div className={`relative mx-auto ${compact ? "h-28 w-28" : "h-38 w-38"}`} aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="key"
              innerRadius="74%"
              outerRadius="100%"
              startAngle={90}
              endAngle={-270}
              stroke="#FFFFFF"
              strokeWidth={2}
              animationDuration={800}
            >
              {data.map((d) => (
                <Cell key={d.key} fill={SEGMENT_COLORS[d.key]} />
              ))}
            </Pie>
            {!compact && (
              <Tooltip
                cursor={false}
                content={({ active, payload }) =>
                  active && payload?.length ? (
                    <div className="rounded-[8px] border border-line bg-white px-3 py-1.5 text-[0.8rem] shadow-[var(--shadow-pop)]">
                      <b>{payload[0].payload.key}</b> <span className="num">{Number(payload[0].value).toFixed(1)}%</span>
                    </div>
                  ) : null
                }
              />
            )}
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className={`num font-bold text-ink ${compact ? "text-[1.15rem]" : "text-[1.5rem]"}`}>
            {percentages.Green.toFixed(1)}%
          </span>
          <span className="text-[0.72rem] font-semibold text-subtle">green</span>
        </div>
      </div>

      <ul className="space-y-2">
        {visibleKeys.map((k) => (
          <li key={k}>
            <div className="flex items-center justify-between text-[0.9rem]">
              <span className="flex items-center gap-2 font-semibold text-ink">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: SEGMENT_COLORS[k] }} />
                {k}
              </span>
              <span className="num font-bold text-ink">
                {percentages[k].toFixed(1)}%
                {counts && !compact && (
                  <span className="ml-2 text-[0.78rem] font-medium text-subtle">{counts[k].toLocaleString()} px</span>
                )}
              </span>
            </div>
            {!compact && (
              <div className="mt-1.5 h-1.5 rounded-full bg-paper">
                <div className="h-full rounded-full" style={{ width: `${Math.max(percentages[k], 0.5)}%`, background: SEGMENT_COLORS[k] }} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
