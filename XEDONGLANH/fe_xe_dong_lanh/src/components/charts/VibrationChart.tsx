"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Telemetry } from "@/types";

const HCM_TIMEZONE = "Asia/Ho_Chi_Minh";

function formatHour(date: Date) {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: HCM_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: HCM_TIMEZONE,
    day: "2-digit",
    month: "2-digit",
  }).format(date);
}

function formatAxisTick(timestamp: number) {
  return formatHour(new Date(timestamp));
}

export function VibrationChart({ data }: { data: Telemetry[] }) {
  const values = [...data]
    .sort(
      (first, second) =>
        new Date(first.timestamp).getTime() -
        new Date(second.timestamp).getTime(),
    )
    .slice(-120)
    .map((item) => {
      const date = new Date(item.timestamp);
      return {
        timestamp: date.getTime(),
        hourLabel: formatHour(date),
        dateLabel: formatDate(date),
        vibration: item.vibrationPeak ?? item.vibration,
      };
    });

  const max = Math.max(0, ...values.map((item) => item.vibration));
  const upperBound = Math.max(0.5, Math.ceil(max * 1.1 * 1000) / 1000);

  return (
    <ResponsiveContainer height={280} width="100%">
      <AreaChart data={values} margin={{ top: 8, right: 8, bottom: 12, left: 8 }}>
        <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
        <XAxis
          dataKey="timestamp"
          type="number"
          scale="time"
          domain={["dataMin", "dataMax"]}
          stroke="rgba(255,255,255,0.35)"
          tickLine={false}
          axisLine={{ stroke: "rgba(255,255,255,0.2)" }}
          tickMargin={12}
          interval="preserveStartEnd"
          minTickGap={24}
          tickFormatter={formatAxisTick}
        />
        <YAxis
          stroke="rgba(255,255,255,0.35)"
          tickLine={false}
          unit="g"
          width={48}
          domain={[0, upperBound]}
        />
        <Tooltip
          contentStyle={{
            background: "#071428",
            border: "1px solid rgba(0,180,255,0.25)",
            borderRadius: 10,
          }}
          formatter={(value: number, name: string) => {
            if (name === "Rung chấn") return [`${value.toFixed(3)} g`, name];
            return [value, name];
          }}
          labelFormatter={(label) => {
            const item = values.find((point) => point.timestamp === label);
            return item ? `${item.hourLabel} | ${item.dateLabel}` : "Mốc thời gian";
          }}
        />
        <Area
          dataKey="vibration"
          name="Rung chấn"
          stroke="#ffb800"
          fill="rgba(255,184,0,0.12)"
          strokeWidth={2}
          activeDot={{ r: 4 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
