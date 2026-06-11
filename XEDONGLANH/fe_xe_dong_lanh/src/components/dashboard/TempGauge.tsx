"use client";

import { temperatureTone, TemperatureThresholds } from "@/lib/utils";

export function TempGauge({
  value,
  live = false,
  thresholds,
}: {
  value?: number;
  live?: boolean;
  thresholds: TemperatureThresholds;
}) {
  const baseline = thresholds.safe - 5;
  const top = Math.max(
    thresholds.critical,
    thresholds.warning,
    thresholds.safe,
    value ?? baseline,
  );
  const range = Math.max(top - baseline, 1);
  const progress = Math.max(
    0,
    Math.min(1, ((value ?? baseline) - baseline) / range),
  );
  const length = 263.9;
  const offset = length * (1 - progress);
  return (
    <div className={live ? "pulse-live rounded-xl p-3" : "p-3"}>
      <svg
        className="mx-auto h-52 w-72 max-w-full"
        viewBox="0 0 240 170"
        role="img"
        aria-label="Đồng hồ nhiệt độ"
      >
        <defs>
          <linearGradient id="temperatureGradient" x1="0%" x2="100%">
            <stop offset="0%" stopColor="#00ff88" />
            <stop
              offset={`${Math.max(
                8,
                Math.min(70, ((thresholds.warning - baseline) / range) * 100),
              )}%`}
              stopColor="#ffb800"
            />
            <stop
              offset={`${Math.max(
                20,
                Math.min(100, ((thresholds.critical - baseline) / range) * 100),
              )}%`}
              stopColor="#ff3b5c"
            />
          </linearGradient>
        </defs>
        <path
          d="M 36 132 A 86 86 0 1 1 204 132"
          fill="none"
          stroke="#0a1f3d"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M 36 132 A 86 86 0 1 1 204 132"
          fill="none"
          stroke="url(#temperatureGradient)"
          strokeDasharray={length}
          strokeDashoffset={offset}
          strokeLinecap="round"
          strokeWidth="12"
          className="transition-all duration-700 ease-out"
        />
        <text
          x="120"
          y="98"
          textAnchor="middle"
          className={`fill-current text-[36px] font-semibold ${temperatureTone(value, thresholds)}`}
        >
          {value === undefined ? "--" : value.toFixed(1)}
        </text>
        <text
          x="120"
          y="122"
          textAnchor="middle"
          className="fill-white/45 text-xs"
        >
          °C KHOANG LẠNH
        </text>
        <text
          x="36"
          y="142"
          textAnchor="middle"
          className="fill-[#00ff88] text-[10px]"
        >
          {baseline.toFixed(0)}°
        </text>
        <text
          x="120"
          y="28"
          textAnchor="middle"
          className="fill-[#ffb800] text-[10px]"
        >
          {thresholds.warning.toFixed(0)}°
        </text>
        <text
          x="204"
          y="142"
          textAnchor="middle"
          className="fill-[#ff3b5c] text-[10px]"
        >
          {Math.max(thresholds.critical, value ?? thresholds.critical).toFixed(0)}°
        </text>
      </svg>
      <div className="flex flex-wrap justify-center gap-5 text-xs text-white/45">
        <span className="text-status-ok">An toàn ≤ {thresholds.safe}°C</span>
        <span className="text-status-warning">
          Cảnh báo &gt; {thresholds.warning}°C
        </span>
        <span className="text-status-critical">
          Nguy cấp &gt; {thresholds.critical}°C
        </span>
      </div>
    </div>
  );
}
