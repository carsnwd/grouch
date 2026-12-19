import { CatalogService, type Tier } from "@grouch/core";
import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useService } from "../../di/ServicesProvider";

export const C = {
  surface: "#18212c",
  text: "#f3ecd8",
  text2: "#9c9c9c",
  grid: "#2b3646",
  s1: "#338ced",
  gold: "#e3b53a",
  bg: "#10161f",
  s2: "#e76624",
  s3: "#00a888",
  s4: "#d28e05",
  s5: "#e24d8b",
};
export const TIER_COLOR: Record<Tier, string> = {
  S: C.s1,
  A: C.s2,
  B: C.s3,
  C: C.s4,
  D: C.s5,
};

const tipStyle = {
  background: "#141c26",
  border: "1px solid #2b3646",
  borderRadius: 4,
  color: C.text,
  fontSize: 12,
};
const axisTick = { fill: C.text2, fontSize: 11 };

export function TierStackBar({
  data,
  height = 320,
}: {
  data: { name: string; [k: string]: number | string }[];
  height?: number;
}) {
  const { tiers: tierLabels } = useService(CatalogService);
  const tiers = Object.keys(tierLabels) as Tier[];
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ left: 4, right: 16, top: 4, bottom: 4 }}
        barCategoryGap={6}
      >
        <CartesianGrid
          horizontal={false}
          stroke={C.grid}
          strokeDasharray="2 4"
        />
        <XAxis type="number" tick={axisTick} stroke={C.grid} />
        <YAxis
          type="category"
          dataKey="name"
          width={128}
          tick={axisTick}
          stroke={C.grid}
          interval={0}
        />
        <Tooltip
          contentStyle={tipStyle}
          cursor={{ fill: "rgba(255,255,255,0.05)" }}
          formatter={(v: any, n: any) => [
            v.toFixed(1),
            tierLabels[n as Tier] ?? n,
          ]}
        />
        <Legend
          wrapperStyle={{ fontSize: 11, color: C.text2 }}
          formatter={(v) => tierLabels[v as Tier]}
        />
        {tiers.map((t, i) => (
          <Bar
            key={t}
            dataKey={t}
            stackId="a"
            fill={TIER_COLOR[t]}
            stroke={C.bg}
            strokeWidth={2}
            radius={i === tiers.length - 1 ? [0, 4, 4, 0] : 0}
            isAnimationActive={false}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ProbBar({
  data,
  height = 260,
  dataKey = "win",
  label = "Win %",
}: {
  data: { name: string; win: number; nom?: number }[];
  height?: number;
  dataKey?: string;
  label?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={data}
        layout="vertical"
        margin={{ left: 4, right: 24, top: 4, bottom: 4 }}
        barCategoryGap={6}
      >
        <CartesianGrid
          horizontal={false}
          stroke={C.grid}
          strokeDasharray="2 4"
        />
        <XAxis
          type="number"
          domain={[0, 100]}
          tick={axisTick}
          stroke={C.grid}
          unit="%"
        />
        <YAxis
          type="category"
          dataKey="name"
          width={130}
          tick={axisTick}
          stroke={C.grid}
          interval={0}
        />
        <Tooltip
          contentStyle={tipStyle}
          cursor={{ fill: "rgba(255,255,255,0.05)" }}
          formatter={(v: any) => [`${v.toFixed(1)}%`, label]}
        />
        <Bar
          dataKey={dataKey}
          fill={C.gold}
          radius={[0, 4, 4, 0]}
          isAnimationActive={false}
          label={{
            position: "right",
            fill: C.text2,
            fontSize: 11,
            formatter: (v: any) => (v >= 1 ? `${Math.round(v)}%` : ""),
          }}
        >
          {data.map((_, i) => (
            <Cell key={i} fill={C.gold} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ScoreLine({
  data,
  height = 220,
}: {
  data: { date: string; score: number }[];
  height?: number;
}) {
  const fmt = (d: string) =>
    new Date(d + "T12:00:00").toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ left: 0, right: 16, top: 8, bottom: 4 }}>
        <CartesianGrid vertical={false} stroke={C.grid} strokeDasharray="2 4" />
        <XAxis
          dataKey="date"
          tickFormatter={fmt}
          tick={axisTick}
          stroke={C.grid}
        />
        <YAxis tick={axisTick} stroke={C.grid} width={36} />
        <Tooltip
          contentStyle={tipStyle}
          labelFormatter={(l: any) => fmt(String(l))}
          formatter={(v: any) => [v.toFixed(1), "Cumulative weighted score"]}
        />
        <Line
          type="stepAfter"
          dataKey="score"
          stroke={C.gold}
          strokeWidth={2}
          dot={{ r: 4, fill: C.gold, stroke: C.bg, strokeWidth: 2 }}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
