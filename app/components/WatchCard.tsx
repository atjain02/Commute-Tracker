'use client';

import { useState, useTransition, useEffect } from 'react';
import { deactivateWatch, triggerCheck } from '../actions';
import type { WatchWithFares, NotificationRow } from '@/lib/db/queries';
import PriceChart from './PriceChart';

function formatTime(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'America/New_York',
  });
}

function formatDate(iso: string) {
  return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
  });
}

function timeAgo(date: Date) {
  const mins = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function PriceDelta({ current, previous }: { current: number; previous: number | null }) {
  if (previous === null || previous === current) return null;
  const delta = current - previous;
  const positive = delta > 0;
  return (
    <span className={`text-xs font-medium ml-1 ${positive ? 'text-red-500' : 'text-green-600'}`}>
      {positive ? '↑' : '↓'}${Math.abs(delta).toFixed(0)}
    </span>
  );
}

// Group fares by train number
function groupByTrain(fares: WatchWithFares['latestFares']) {
  const map = new Map<string, WatchWithFares['latestFares']>();
  for (const fare of fares) {
    const key = fare.trainNumber ?? '?';
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(fare);
  }
  return map;
}

function NotificationsPanel({ watchId }: { watchId: number }) {
  const [notifs, setNotifs] = useState<NotificationRow[] | null>(null);
  const [expanded, setExpanded] = useState<number | null>(null);

  useEffect(() => {
    fetch(`/api/watches/notifications?watchId=${watchId}`)
      .then(r => r.json())
      .then(setNotifs);
  }, [watchId]);

  if (!notifs) return <div className="px-5 py-3 text-xs text-gray-400">Loading...</div>;
  if (!notifs.length) return <div className="px-5 py-3 text-xs text-gray-400">No notifications sent yet.</div>;

  return (
    <div className="divide-y divide-gray-50">
      {notifs.map(n => (
        <div key={n.id}>
          <button
            onClick={() => setExpanded(expanded === n.id ? null : n.id)}
            className="w-full px-5 py-3 text-left hover:bg-gray-50 flex items-center justify-between transition-colors"
          >
            <div>
              <p className="text-xs font-medium text-gray-800">{n.subject}</p>
              <p className="text-xs text-gray-400 mt-0.5">
                {new Date(n.sentAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true })}
                {' · '}{n.fareCount} fare{n.fareCount > 1 ? 's' : ''} · from ${n.lowestPrice}
              </p>
            </div>
            <span className="text-gray-300 text-xs ml-2">{expanded === n.id ? '▲' : '▼'}</span>
          </button>
          {expanded === n.id && (
            <pre className="px-5 pb-4 text-xs text-gray-600 whitespace-pre-wrap font-mono bg-gray-50">{n.body}</pre>
          )}
        </div>
      ))}
    </div>
  );
}

export default function WatchCard({ watch }: { watch: WatchWithFares }) {
  const [isPending, startTransition] = useTransition();
  const [expandedTrain, setExpandedTrain] = useState<string | null>(null);
  const [showNotifs, setShowNotifs] = useState(false);

  const trains = groupByTrain(watch.latestFares);
  const lowestPrice = watch.latestFares.length
    ? Math.min(...watch.latestFares.map((f) => f.price))
    : null;

  return (
    <div className={`bg-white border rounded-xl shadow-sm overflow-hidden ${!watch.active ? 'opacity-60' : ''}`}>
      {/* Header */}
      <div className="px-5 py-4 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <span className="text-xl font-bold text-gray-900 font-mono">
              {watch.origin} → {watch.destination}
            </span>
            {!watch.active && (
              <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">inactive</span>
            )}
            {watch.active && lowestPrice !== null && watch.targetPrice && lowestPrice <= watch.targetPrice && (
              <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">🎯 target hit</span>
            )}
          </div>
          <div className="flex items-center gap-3 text-sm text-gray-500">
            <span>{formatDate(watch.travelDate)}</span>
            {watch.targetPrice && (
              <span className="text-blue-600 font-medium">target &lt; ${watch.targetPrice}</span>
            )}
            {watch.lastChecked && (
              <span>checked {timeAgo(watch.lastChecked)}</span>
            )}
            {!watch.lastChecked && (
              <span className="text-amber-600">not checked yet</span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {watch.active && (
            <button
              onClick={() => startTransition(() => triggerCheck(watch.id))}
              disabled={isPending}
              className="text-xs border border-gray-300 hover:border-blue-400 hover:text-blue-600 text-gray-600 rounded-lg px-3 py-1.5 transition-colors disabled:opacity-50"
            >
              {isPending ? 'Checking…' : 'Check now'}
            </button>
          )}
          {watch.active && (
            <button
              onClick={() => startTransition(() => deactivateWatch(watch.id))}
              disabled={isPending}
              className="text-xs border border-gray-300 hover:border-red-400 hover:text-red-600 text-gray-500 rounded-lg px-3 py-1.5 transition-colors disabled:opacity-50"
            >
              Stop
            </button>
          )}
        </div>
      </div>

      {/* Fares */}
      {watch.latestFares.length > 0 ? (
        <div className="border-t border-gray-100 divide-y divide-gray-50">
          {[...trains.entries()].map(([trainNum, fares]) => {
            const dep = fares[0]?.departureTime;
            const arr = fares[0]?.arrivalTime;
            const routeName = fares[0]?.routeName;
            const isExpanded = expandedTrain === trainNum;
            return (
              <div key={trainNum}>
                <button
                  onClick={() => setExpandedTrain(isExpanded ? null : trainNum)}
                  className="w-full px-5 py-3 text-left hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Train {trainNum}</span>
                      {routeName && <span className="text-xs text-gray-400">{routeName}</span>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-400">
                        {formatTime(dep)} → {formatTime(arr)}
                      </span>
                      <span className="text-gray-300 text-xs">{isExpanded ? '▲' : '▼'}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {fares.map((fare, i) => {
                      const isLowest = fare.price === lowestPrice;
                      return (
                        <div
                          key={i}
                          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm ${
                            isLowest
                              ? 'bg-blue-50 border border-blue-200'
                              : 'bg-gray-50 border border-gray-200'
                          }`}
                        >
                          <span className="text-gray-500 text-xs">{fare.travelClass}/{fare.fareFamily}</span>
                          <span className={`font-semibold ${isLowest ? 'text-blue-700' : 'text-gray-800'}`}>
                            ${fare.price}
                          </span>
                          <PriceDelta current={fare.price} previous={fare.previousPrice} />
                          {fare.inventory !== null && fare.inventory <= 4 && (
                            <span className="text-xs text-amber-600 ml-0.5">{fare.inventory} left</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-5 pb-4 bg-gray-50 border-t border-gray-100">
                    <PriceChart
                      watchId={watch.id}
                      trainNumber={trainNum}
                      targetPrice={watch.targetPrice}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="border-t border-gray-100 px-5 py-6 text-center text-sm text-gray-400">
          No fares fetched yet — hit <strong>Check now</strong> to run the first check.
        </div>
      )}

      {/* Notifications history */}
      <div className="border-t border-gray-100">
        <button
          onClick={() => setShowNotifs(v => !v)}
          className="w-full px-5 py-2.5 text-left text-xs font-medium text-gray-400 hover:text-gray-600 hover:bg-gray-50 flex items-center justify-between transition-colors"
        >
          <span>Notification history</span>
          <span>{showNotifs ? '▲' : '▼'}</span>
        </button>
        {showNotifs && <NotificationsPanel watchId={watch.id} />}
      </div>
    </div>
  );
}
