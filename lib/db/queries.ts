import { db } from '.';
import { watches, priceSnapshots, notifications } from './schema';
import { eq, desc, and } from 'drizzle-orm';

export type NotificationRow = typeof notifications.$inferSelect;

export async function getNotificationsForWatch(watchId: number): Promise<NotificationRow[]> {
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.watchId, watchId))
    .orderBy(desc(notifications.sentAt))
    .limit(20);
}

export type FareRow = {

  trainNumber: string | null;
  routeName: string | null;
  departureTime: string | null;
  arrivalTime: string | null;
  travelClass: string | null;
  fareFamily: string | null;
  price: number;
  inventory: number | null;
  previousPrice: number | null;
  fetchedAt: Date;
};

export type WatchWithFares = typeof watches.$inferSelect & {
  latestFares: FareRow[];
  lastChecked: Date | null;
};

export async function getWatchesWithFares(userId: string): Promise<WatchWithFares[]> {
  const allWatches = await db
    .select()
    .from(watches)
    .where(eq(watches.userId, userId))
    .orderBy(desc(watches.active), watches.travelDate);

  return Promise.all(allWatches.map(fetchLatestFaresForWatch));
}

async function fetchLatestFaresForWatch(watch: typeof watches.$inferSelect): Promise<WatchWithFares> {
  // Get all snapshots for this watch, ordered by time desc
  const snapshots = await db
    .select()
    .from(priceSnapshots)
    .where(eq(priceSnapshots.watchId, watch.id))
    .orderBy(desc(priceSnapshots.fetchedAt))
    .limit(100);

  if (!snapshots.length) {
    return { ...watch, latestFares: [], lastChecked: null };
  }

  // Group into fetch batches by time (within 60s = same batch)
  const batches: (typeof snapshots)[] = [];
  let currentBatch: typeof snapshots = [];
  let batchTime: Date | null = null;

  for (const snap of snapshots) {
    if (!batchTime || Math.abs(snap.fetchedAt.getTime() - batchTime.getTime()) > 60_000) {
      if (currentBatch.length) batches.push(currentBatch);
      currentBatch = [snap];
      batchTime = snap.fetchedAt;
    } else {
      currentBatch.push(snap);
    }
  }
  if (currentBatch.length) batches.push(currentBatch);

  const latest = batches[0] ?? [];
  const previous = batches[1] ?? [];

  // Build a price map from previous batch: trainNumber+fareFamily → price
  const prevMap = new Map<string, number>();
  for (const s of previous) {
    prevMap.set(`${s.trainNumber}|${s.fareFamily}`, s.price);
  }

  const latestFares: FareRow[] = latest.map((s) => ({
    trainNumber: s.trainNumber,
    routeName: s.routeName,
    departureTime: s.departureTime,
    arrivalTime: s.arrivalTime,
    travelClass: s.travelClass,
    fareFamily: s.fareFamily,
    price: s.price,
    inventory: s.inventory,
    previousPrice: prevMap.get(`${s.trainNumber}|${s.fareFamily}`) ?? null,
    fetchedAt: s.fetchedAt,
  }));

  // Sort by departure time, then price
  latestFares.sort((a, b) => {
    if (a.departureTime && b.departureTime) {
      return a.departureTime.localeCompare(b.departureTime) || a.price - b.price;
    }
    return a.price - b.price;
  });

  return {
    ...watch,
    latestFares,
    lastChecked: latest[0]?.fetchedAt ?? null,
  };
}
