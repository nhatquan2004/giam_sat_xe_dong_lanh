"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { startOfHour, subHours } from "date-fns";
import { TemperatureThresholds } from "@/lib/utils";
import { Telemetry } from "@/types";

const HISTORY_HOURS = 6;
const HCM_TIMEZONE = "Asia/Ho_Chi_Minh";

interface TempBucketPoint {
  tickKey: string;
  bucketStartIso: string;
  hourLabel: string;
  dateLabel: string;
  rangeLabel: string;
  average: number | null;
  minimum: number | null;
  maximum: number | null;
  sampleCount: number;
}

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

function roundTick(value: number): number {
  return Math.round(value);
}

function buildTicks(maxTemp: number, thresholds: TemperatureThresholds) {
  const safe = thresholds.safe;
  const baseline = safe - 5;
  const top = Math.max(maxTemp, thresholds.critical, safe);
  const step = Math.max((top - safe) / 3, 1);
  const upperMidLow = roundTick(safe + step);
  const upperMidHigh = roundTick(safe + step * 2);
  const roundedTop = roundTick(top);
  const roundedSafe = roundTick(safe);
  const roundedBaseline = roundTick(baseline);

  return Array.from(
    new Set([
      roundedTop,
      upperMidHigh,
      upperMidLow,
      roundedSafe,
      roundedBaseline,
    ]),
  ).sort((a, b) => a - b);
}

function buildHourlyBuckets(data: Telemetry[]): TempBucketPoint[] {
  const sorted = [...data].sort(
    (first, second) =>
      new Date(first.timestamp).getTime() - new Date(second.timestamp).getTime(),
  );
  const anchor = startOfHour(
    sorted.at(-1) ? new Date(sorted.at(-1)!.timestamp) : new Date(),
  );
  const bucketStarts = Array.from({ length: HISTORY_HOURS }, (_, index) =>
    subHours(anchor, HISTORY_HOURS - 1 - index),
  );

  return bucketStarts.map((bucketStart, index) => {
    const bucketEnd = new Date(bucketStart.getTime() + 60 * 60 * 1000);
    const samples = sorted.filter((item) => {
      const timestamp = new Date(item.timestamp).getTime();
      return (
        timestamp >= bucketStart.getTime() && timestamp < bucketEnd.getTime()
      );
    });
    const temperatures = samples.map((item) => item.temperature);
    const average = temperatures.length
      ? temperatures.reduce((sum, value) => sum + value, 0) / temperatures.length
      : null;
    const minimum = temperatures.length ? Math.min(...temperatures) : null;
    const maximum = temperatures.length ? Math.max(...temperatures) : null;

    return {
      tickKey: `${index}-${bucketStart.toISOString()}`,
      bucketStartIso: bucketStart.toISOString(),
      hourLabel: formatHour(bucketStart),
      dateLabel: formatDate(bucketStart),
      rangeLabel: `${formatHour(bucketStart)} - ${formatHour(bucketEnd)}`,
      average,
      minimum,
      maximum,
      sampleCount: samples.length,
    };
  });
}

export function TempChart({
  data,
  thresholds,
}: {
  data: Telemetry[];
  thresholds: TemperatureThresholds;
}) {
  const values = buildHourlyBuckets(data);
  const temps = values
    .map((item) => item.average)
    .filter((value): value is number => typeof value === "number");
  const maxTemp = temps.length ? Math.max(...temps) : thresholds.safe;
  const yTicks = buildTicks(maxTemp, thresholds);
  const domainMin = thresholds.safe - 5;
  const domainMax = Math.max(...yTicks);

  return (
    <ResponsiveContainer height={320} width="100%">
      <LineChart data={values} margin={{ top: 20, right: 20, bottom: 60, left: 12 }}>
        <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
        <ReferenceLine
          y={thresholds.safe}
          stroke="rgba(0,255,136,0.45)"
          strokeDasharray="4 4"
          ifOverflow="extendDomain"
          label={{
            value: `An toàn ${thresholds.safe}°C`,
            fill: "rgba(0,255,136,0.9)",
            fontSize: 11,
            position: "insideTopLeft",
          }}
        />
        <ReferenceLine
          y={thresholds.warning}
          stroke="rgba(255,184,0,0.45)"
          strokeDasharray="4 4"
          ifOverflow="extendDomain"
          label={{
            value: `Cảnh báo ${thresholds.warning}°C`,
            fill: "rgba(255,184,0,0.9)",
            fontSize: 11,
            position: "insideTopLeft",
          }}
        />
        <ReferenceLine
          y={thresholds.critical}
          stroke="rgba(255,59,92,0.45)"
          strokeDasharray="4 4"
          ifOverflow="extendDomain"
          label={{
            value: `Nguy cấp ${thresholds.critical}°C`,
            fill: "rgba(255,59,92,0.9)",
            fontSize: 11,
            position: "insideTopLeft",
          }}
        />
        <XAxis
          dataKey="tickKey"
          stroke="rgba(255,255,255,0.35)"
          axisLine={{ stroke: "rgba(255,255,255,0.2)" }}
          tickLine={false}
          interval={0}
          minTickGap={0}
          padding={{ left: 20, right: 20 }}
          tick={({ x, y, payload }) => {
            const point = values.find((item) => item.tickKey === payload.value);
            return (
              <g transform={`translate(${x},${y + 22})`}>
                <text
                  x={0}
                  y={0}
                  fill="rgba(255,255,255,0.62)"
                  textAnchor="middle"
                  style={{ fontSize: 11 }}
                >
                  <tspan x={0} dy="0">
                    {point?.hourLabel ?? ""}
                  </tspan>
                  <tspan x={0} dy="16">
                    {point?.dateLabel ?? ""}
                  </tspan>
                </text>
              </g>
            );
          }}
        />
        <YAxis
          domain={[domainMin, domainMax]}
          ticks={yTicks}
          stroke="rgba(255,255,255,0.35)"
          axisLine={{ stroke: "rgba(255,255,255,0.2)" }}
          tickLine={false}
          unit="°C"
          width={56}
        />
        <Tooltip
          contentStyle={{
            background: "#071428",
            border: "1px solid rgba(0,180,255,0.25)",
            borderRadius: 10,
          }}
          formatter={(value: number | string | null) =>
            value === null
              ? ["Chưa có dữ liệu", "Nhiệt độ trung bình"]
              : [`${Number(value).toFixed(1)} °C`, "Nhiệt độ trung bình"]
          }
          labelFormatter={(_, payload) => {
            const item = payload?.[0]?.payload as TempBucketPoint | undefined;
            if (!item) return "Mốc thời gian";
            const average =
              item.average === null ? "--" : `${item.average.toFixed(1)} °C`;
            const minimum =
              item.minimum === null ? "--" : `${item.minimum.toFixed(1)} °C`;
            const maximum =
              item.maximum === null ? "--" : `${item.maximum.toFixed(1)} °C`;
            return `${item.rangeLabel} | ${item.dateLabel}\nTB: ${average} · Thấp nhất: ${minimum} · Cao nhất: ${maximum} · ${item.sampleCount} mẫu`;
          }}
        />
        <Line
          dataKey="average"
          name="Nhiệt độ trung bình"
          type="monotone"
          stroke="#00d4ff"
          strokeWidth={3}
          dot={{ r: 4, fill: "#00d4ff" }}
          activeDot={{ r: 6, fill: "#00d4ff" }}
          connectNulls={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
