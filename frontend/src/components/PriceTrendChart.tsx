import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../context/ThemeContext';
import type { PriceTrendResponse } from '../types';
import { formatMoney } from '../utils/formatters';

const LINE_COLORS = ['#A99AEF', '#42C98A', '#D6C8FF', '#F07878', '#60A5FA'];

const RANGES: Array<{ value: '7d' | '30d' | '3m' | '6m' | '1y'; label: string }> = [
  { value: '7d', label: '7D' },
  { value: '30d', label: '30D' },
  { value: '3m', label: '3M' },
  { value: '6m', label: '6M' },
  { value: '1y', label: '1Y' },
];

interface PriceTrendChartProps {
  data: PriceTrendResponse | null;
  range: '7d' | '30d' | '3m' | '6m' | '1y';
  onRangeChange: (r: '7d' | '30d' | '3m' | '6m' | '1y') => void;
  height?: number;
  darkSurface?: boolean;
}

export function PriceTrendChart({
  data,
  range,
  onRangeChange,
  height = 320,
  darkSurface = false,
}: PriceTrendChartProps) {
  const { theme } = useTheme();
  const isDark = darkSurface || theme === 'dark';

  const series = data?.seriesMeta ?? [];
  const points = data?.points ?? [];
  const displayCurrency = series[0]?.displayCurrency || 'USD';

  return (
    <div className="w-full">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          {data?.smartphone && (
            <p className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-obsidian dark:text-white'}`}>
              {data.smartphone.brand?.name} {data.smartphone.model}
            </p>
          )}
          <p className="text-xs text-muted">
            Historical market trajectory ({range.toUpperCase()}) · Display currency: {displayCurrency}
          </p>
        </div>

        <div
          className={`inline-flex rounded-full border p-1 ${
            isDark
              ? 'border-white/10 bg-obsidian'
              : 'border-slate-200 bg-pearl dark:border-white/10 dark:bg-obsidian'
          }`}
        >
          {RANGES.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => onRangeChange(item.value)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                range === item.value
                  ? 'bg-lavender text-obsidian shadow-sm'
                  : isDark
                    ? 'text-muted hover:text-white'
                    : 'text-slate-600 hover:text-obsidian dark:text-muted dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {points.length === 0 || series.length === 0 ? (
        <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-white/15 text-sm text-muted">
          No historical price points recorded for this selection and timeframe.
        </div>
      ) : (
        <div style={{ width: '100%', height }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={points} margin={{ top: 10, right: 16, left: 6, bottom: 4 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}
              />
              <XAxis
                dataKey="label"
                tick={{ fill: '#A0A0AA', fontSize: 11 }}
                tickLine={false}
                axisLine={{ stroke: isDark ? 'rgba(255,255,255,0.12)' : '#cbd5e1' }}
              />
              <YAxis
                tick={{ fill: '#A0A0AA', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={72}
                tickFormatter={(val: number) =>
                  val >= 1000 ? `${Math.round(val / 1000)}k` : String(val)
                }
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDark ? '#08090D' : '#ffffff',
                  borderColor: isDark ? 'rgba(169,154,239,0.35)' : '#e2e8f0',
                  borderRadius: '14px',
                  fontSize: '12px',
                  color: isDark ? '#ffffff' : '#08090D',
                }}
                formatter={(value: number, name: string) => {
                  const found = series.find((s) => s.key === name);
                  const label = found ? `${found.marketName} (${found.cityName})` : name;
                  return [formatMoney(Number(value), found?.displayCurrency || displayCurrency), label];
                }}
              />
              <Legend
                formatter={(value: string) => {
                  const found = series.find((s) => s.key === value);
                  return found ? `${found.marketName}, ${found.cityName}` : value;
                }}
                wrapperStyle={{ fontSize: '12px', color: '#A0A0AA' }}
              />
              {series.map((s, idx) => (
                <Line
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  stroke={LINE_COLORS[idx % LINE_COLORS.length]}
                  strokeWidth={2.6}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5.5 }}
                  animationDuration={750}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {series.length > 0 && (
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {series.map((s, idx) => (
            <div
              key={s.key}
              className={`rounded-2xl border p-3.5 transition-colors ${
                isDark
                  ? 'border-white/10 bg-obsidian/70'
                  : 'border-slate-200/80 bg-pearl/70 dark:border-white/10 dark:bg-obsidian/70'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: LINE_COLORS[idx % LINE_COLORS.length] }}
                />
                <span
                  className={`truncate text-xs font-semibold ${
                    isDark ? 'text-white' : 'text-obsidian dark:text-white'
                  }`}
                >
                  {s.marketName}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-muted">
                {s.cityName}, {s.countryName}
              </p>
              <div className="mt-2 flex items-baseline justify-between">
                <span
                  className={`tabular-nums text-sm font-bold ${
                    isDark ? 'text-white' : 'text-obsidian dark:text-white'
                  }`}
                >
                  {s.currentPrice !== null ? formatMoney(s.currentPrice, s.displayCurrency) : 'N/A'}
                </span>
                <span
                  className={`tabular-nums text-xs font-semibold ${
                    s.changePercent < 0
                      ? 'text-gain'
                      : s.changePercent > 0
                        ? 'text-loss'
                        : 'text-muted'
                  }`}
                >
                  {s.changePercent > 0 ? `+${s.changePercent}%` : `${s.changePercent}%`}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
