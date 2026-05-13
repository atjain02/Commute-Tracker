'use client';

import { useEffect, useState } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ReferenceLine, ResponsiveContainer, Legend,
} from 'recharts';
import type { PriceSnapshot } from '@/lib/db/schema';

type Props = {
  watchId: number;
  trainNumber: string;
  targetPrice?: number | null;
};

type ChartPoint = {
  time: number;
  label: string;
  [fareFamily: string]: number | string;
};

const COLORS = ['#2563eb', '#16a34a', '#d97706', '#dc2626', '#7c3aed'];

function formatTime(ts: number) {
  return new Date(ts).toLocaleString('en-US', {
    month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  });
}

export default function PriceChart({ watchId, trainNumber, targetPrice }: Props) {
  const [snapshots, setSnapshots] = useState<PriceSnapshot[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/watches/history?watchId=${watchId}`)
      .then((r) => r.json())
      .then((data: PriceSnapshot[]) => {
        setSnapshots(data.filter((s) => s.trainNumber === trainNumber));
        setLoading(false);
      });
  }, [watchId, trainNumber]);

  if (loading) {
    return <div className="h-48 flex items-center justify-center text-sm text-gray-400">Loading…</div>;
  }

  if (!snapshots.length) {
    return <div className="h-24 flex items-center justify-center text-sm text-gray-400">No history yet.</div>;
  }

  // Get unique fare families
  const fareFamilies = [...new Set(snapshots.map((s) => s.fareFamily ?? 'unknown'))];

  // Build chart points: one per fetch time, with a key per fare family
  const byTime = new Map<number, ChartPoint>();
  for (const snap of snapshots) {
    const ts = new Date(snap.fetchedAt).getTime();
    if (!byTime.has(ts)) {
      byTime.set(ts, { time: ts, label: formatTime(ts) });
    }
    const pt = byTime.get(ts)!;
    pt[snap.fareFamily ?? 'unknown'] = snap.price;
  }

  const data = [...byTime.values()].sort((a, b) => a.time - b.time);

  const minPrice = Math.min(...snapshots.map((s) => s.price));
  const maxPrice = Math.max(...snapshots.map((s) => s.price));
  const padding = Math.max(10, (maxPrice - minPrice) * 0.2);

  return (
    <div className="pt-2 pb-1">
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data} margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 10, fill: '#9ca3af' }}
            tickLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            domain={[Math.floor(minPrice - padding), Math.ceil(maxPrice + padding)]}
            tick={{ fontSize: 10, fill: '#9ca3af' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => `$${v}`}
            width={40}
          />
          <Tooltip
            formatter={(value, name) => [`$${value}`, name]}
            labelFormatter={(label) => label}
            contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e5e7eb' }}
          />
          {fareFamilies.length > 1 && <Legend wrapperStyle={{ fontSize: 11 }} />}
          {fareFamilies.map((ff, i) => (
            <Line
              key={ff}
              type="monotone"
              dataKey={ff}
              stroke={COLORS[i % COLORS.length]}
              strokeWidth={2}
              dot={{ r: 3 }}
              connectNulls
            />
          ))}
          {targetPrice != null && (
            <ReferenceLine
              y={targetPrice}
              stroke="#22c55e"
              strokeDasharray="4 4"
              label={{ value: `target $${targetPrice}`, position: 'insideTopRight', fontSize: 10, fill: '#16a34a' }}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
