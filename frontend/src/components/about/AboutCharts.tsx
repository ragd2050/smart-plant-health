"use client";

import { Bar, BarChart, CartesianGrid, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CONFUSION, DATASET, EVALUATION } from "@/lib/project-data";

const HEALTHY = "#32A874";
const UNHEALTHY = "#F3C76B";
const tooltipStyle = { border: "1px solid #E4EBE5", borderRadius: 8, fontSize: 13, boxShadow: "0 4px 16px rgba(36,55,47,.08)" };
const fmt = (v: unknown) => `${Number(v) % 1 === 0 ? Number(v).toFixed(0) : Number(v).toFixed(1)}%`;

export function SplitChart() {
  return (
    <div className="h-60" role="img" aria-label="Images per split: training 69 healthy and 138 unhealthy; validation 15 and 30; test 15 and 30.">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={DATASET.splits} layout="vertical" margin={{ top: 4, right: 36, left: 4, bottom: 4 }} barSize={24}>
          <CartesianGrid horizontal={false} stroke="#E4EBE5" />
          <XAxis type="number" tick={{ fontSize: 12, fill: "#64736A" }} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="split" tick={{ fontSize: 13, fill: "#24372F", fontWeight: 600 }} axisLine={false} tickLine={false} width={86} />
          <Tooltip cursor={{ fill: "rgba(50,168,116,0.08)" }} contentStyle={tooltipStyle} />
          <Legend iconType="circle" iconSize={9} wrapperStyle={{ fontSize: 13 }} />
          <Bar dataKey="healthy" name="Healthy" stackId="a" fill={HEALTHY} radius={[4, 0, 0, 4]} />
          <Bar dataKey="unhealthy" name="Unhealthy" stackId="a" fill={UNHEALTHY} radius={[0, 4, 4, 0]}>
            <LabelList
              valueAccessor={(entry: { payload: { healthy: number; unhealthy: number } }) => entry.payload.healthy + entry.payload.unhealthy}
              position="right"
              style={{ fontSize: 12, fill: "#64736A", fontWeight: 600 }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PerClassChart() {
  const data = [
    { cls: "Healthy", Recall: EVALUATION.healthyRecall * 100, Precision: EVALUATION.healthyPrecision * 100 },
    { cls: "Unhealthy", Recall: EVALUATION.unhealthyRecall * 100, Precision: EVALUATION.unhealthyPrecision * 100 },
  ];
  return (
    <div className="h-64" role="img" aria-label="Healthy: recall 100%, precision 62.5%. Unhealthy: recall 70%, precision 100%.">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 22, right: 8, left: -14, bottom: 4 }} barGap={6} barSize={36}>
          <CartesianGrid vertical={false} stroke="#E4EBE5" />
          <XAxis dataKey="cls" tick={{ fontSize: 13, fill: "#24372F", fontWeight: 600 }} axisLine={false} tickLine={false} />
          <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} unit="%" tick={{ fontSize: 12, fill: "#64736A" }} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: "rgba(50,168,116,0.08)" }} contentStyle={tooltipStyle} formatter={fmt} />
          <Legend iconType="circle" iconSize={9} wrapperStyle={{ fontSize: 13 }} />
          <Bar dataKey="Recall" fill="#32A874" radius={[4, 4, 0, 0]}>
            <LabelList dataKey="Recall" position="top" formatter={fmt} style={{ fontSize: 12, fill: "#24372F", fontWeight: 700 }} />
          </Bar>
          <Bar dataKey="Precision" fill="#BFE6CF" radius={[4, 4, 0, 0]}>
            <LabelList dataKey="Precision" position="top" formatter={fmt} style={{ fontSize: 12, fill: "#24372F", fontWeight: 700 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ConfusionMatrix() {
  const rows = [
    { actual: "Healthy", cells: [{ n: CONFUSION.healthy.healthy, hit: true }, { n: CONFUSION.healthy.unhealthy, hit: false }] },
    { actual: "Unhealthy", cells: [{ n: CONFUSION.unhealthy.healthy, hit: false }, { n: CONFUSION.unhealthy.unhealthy, hit: true }] },
  ];
  return (
    <table className="w-full table-fixed border-separate border-spacing-2 text-[0.84rem]">
      <caption className="sr-only">Confusion matrix on the 45-image test set</caption>
      <thead>
        <tr>
          <td className="w-[30%]" />
          <th scope="col" className="pb-1 font-semibold text-muted">Predicted Healthy</th>
          <th scope="col" className="pb-1 font-semibold text-muted">Predicted Unhealthy</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.actual}>
            <th scope="row" className="pr-2 text-right font-semibold text-muted">Actual {r.actual}</th>
            {r.cells.map((c, i) => (
              <td
                key={i}
                className={`num h-20 rounded-[8px] text-center text-[1.6rem] font-bold ${
                  c.hit ? "bg-mint text-green-ink ring-1 ring-brand/30" : c.n ? "bg-warn-bg text-warn-ink ring-1 ring-warn/20" : "bg-paper text-subtle"
                }`}
              >
                {c.n}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
