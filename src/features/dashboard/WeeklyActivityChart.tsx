import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  ReferenceLine,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { DailyActivityChartPoint } from '../../lib/calculations/analytics';

interface WeeklyActivityChartProps {
  data: DailyActivityChartPoint[];
}

export const WeeklyActivityChart: React.FC<WeeklyActivityChartProps> = ({ data }) => {
  const avgBaseline = Math.round(
    data.reduce((sum, d) => sum + (d.totalActivityMinutes || 0), 0) / (data.length || 1)
  );

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-surface-elevated/95 border border-hairline-strong p-3 rounded-xl shadow-2xl backdrop-blur-md text-xs space-y-1.5">
          <div className="font-semibold text-ink-primary border-b border-hairline pb-1.5 mb-1 flex items-center justify-between gap-4">
            <span>{label}</span>
            <span className="text-[10px] text-ink-faint font-mono uppercase tracking-wider">
              Telemetry
            </span>
          </div>
          {payload.map((entry: any, index: number) => (
            <div key={`item-${index}`} className="flex items-center justify-between gap-5">
              <span className="flex items-center gap-2 text-ink-muted">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                <span>{entry.name}</span>
              </span>
              <span className="font-mono font-semibold text-ink-primary tabular-nums">
                {entry.dataKey === 'totalNegativeMinutes' && entry.value > 0
                  ? `-${entry.value}m`
                  : `${entry.value}m`}
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-64 sm:h-72 min-h-[256px]">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-hairline)" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="var(--text-faint)"
            tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: 'var(--border-hairline)' }}
          />
          <YAxis
            stroke="var(--text-faint)"
            tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            unit="m"
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
          <Legend
            verticalAlign="top"
            align="right"
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ paddingBottom: 14, fontSize: 11, color: 'var(--text-muted)' }}
          />
          {avgBaseline > 0 && (
            <ReferenceLine
              y={avgBaseline}
              stroke="var(--text-faint)"
              strokeDasharray="3 3"
              strokeOpacity={0.5}
            />
          )}
          <Bar
            dataKey="studyMinutes"
            name="Study & Focus"
            fill="#38BDF8"
            radius={[4, 4, 0, 0]}
            maxBarSize={14}
            isAnimationActive={false}
          />
          <Bar
            dataKey="workoutMinutes"
            name="Workout"
            fill="#34D399"
            radius={[4, 4, 0, 0]}
            maxBarSize={14}
            isAnimationActive={false}
          />
          <Bar
            dataKey="readingMinutes"
            name="Reading"
            fill="#94A3B8"
            radius={[4, 4, 0, 0]}
            maxBarSize={14}
            isAnimationActive={false}
          />
          <Bar
            dataKey="totalNegativeMinutes"
            name="Leisure / Vices"
            fill="#FB7185"
            radius={[4, 4, 0, 0]}
            maxBarSize={14}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="baselineIndicator"
            name="7d Moving Avg"
            stroke="var(--text-primary)"
            strokeWidth={2}
            dot={{ fill: 'var(--text-primary)', r: 3, strokeWidth: 0 }}
            activeDot={{ r: 5, fill: 'var(--text-primary)', stroke: '#38BDF8', strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};
