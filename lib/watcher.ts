import { db } from './db';
import { watches, priceSnapshots, alertsSent, userPreferences, notifications } from './db/schema';
import { fetchFares } from './scraper';
import { sendConsolidatedAlert, buildConsolidatedMessage, type AlertFare } from './notify';
import { eq, and, min, gte, desc } from 'drizzle-orm';

const MIN_ABS_DROP = 10;
const RE_ALERT_PCT = 0.15;

export async function checkWatch(watchId: number) {
  const watch = await db.query.watches.findFirst({
    where: eq(watches.id, watchId),
  });

  if (!watch || !watch.active) return;

  const expiryDate = watch.expiresAt ?? new Date(watch.travelDate + 'T23:59:59');
  if (new Date() > expiryDate) {
    await db.update(watches).set({ active: false }).where(eq(watches.id, watchId));
    console.log(`Watch ${watchId} expired, deactivated.`);
    return;
  }

  const prefs = await db.query.userPreferences.findFirst({
    where: eq(userPreferences.userId, watch.userId),
  });

  if (!prefs) {
    console.warn(`No preferences for user ${watch.userId}, skipping`);
    return;
  }

  console.log(`Checking watch ${watchId}: ${watch.origin}->${watch.destination} on ${watch.travelDate}`);

  let fares;
  try {
    fares = await fetchFares(watch.origin, watch.destination, watch.travelDate);
  } catch (err) {
    console.error(`Fetch failed for watch ${watchId}:`, err);
    return;
  }

  if (!fares.length) return;

  const validFares = fares.filter((f) => f.price !== null);

  // Query per-combo history BEFORE inserting
  type ComboHistory = { historicalMin: number | null; lastAlertedPrice: number | null };
  const comboHistory = new Map<string, ComboHistory>();

  for (const fare of validFares) {
    const key = `${fare.trainNumber}|${fare.fareFamily}`;
    if (comboHistory.has(key)) continue;

    const [minRow] = await db
      .select({ minPrice: min(priceSnapshots.price) })
      .from(priceSnapshots)
      .where(and(
        eq(priceSnapshots.watchId, watch.id),
        eq(priceSnapshots.trainNumber, fare.trainNumber ?? ''),
        eq(priceSnapshots.fareFamily, fare.fareFamily ?? ''),
      ));

    const lastAlert = await db
      .select({ price: priceSnapshots.price })
      .from(alertsSent)
      .innerJoin(priceSnapshots, eq(alertsSent.snapshotId, priceSnapshots.id))
      .where(and(
        eq(alertsSent.watchId, watch.id),
        eq(priceSnapshots.trainNumber, fare.trainNumber ?? ''),
        eq(priceSnapshots.fareFamily, fare.fareFamily ?? ''),
      ))
      .orderBy(desc(alertsSent.sentAt))
      .limit(1);

    comboHistory.set(key, {
      historicalMin: minRow?.minPrice ?? null,
      lastAlertedPrice: lastAlert[0]?.price ?? null,
    });
  }

  // Insert snapshots
  const inserted = await db
    .insert(priceSnapshots)
    .values(validFares.map((f) => ({
      watchId: watch.id,
      trainNumber: f.trainNumber,
      routeName: f.routeName,
      departureTime: f.departureTime,
      arrivalTime: f.arrivalTime,
      travelClass: f.travelClass,
      fareFamily: f.fareFamily,
      price: f.price!,
      inventory: f.inventory,
    })))
    .returning();

  // Collect all fares that qualify for an alert
  const alertFares: AlertFare[] = [];

  for (const snapshot of inserted) {
    const key = `${snapshot.trainNumber}|${snapshot.fareFamily}`;
    const { historicalMin, lastAlertedPrice } = comboHistory.get(key) ?? {
      historicalMin: null, lastAlertedPrice: null,
    };

    let alertType: 'target_hit' | 'price_drop' | null = null;
    let previousPrice: number | undefined;

    if (lastAlertedPrice !== null) {
      if (snapshot.price <= lastAlertedPrice * (1 - RE_ALERT_PCT)) {
        alertType = watch.targetPrice != null && snapshot.price <= watch.targetPrice
          ? 'target_hit' : 'price_drop';
        previousPrice = lastAlertedPrice;
      }
    } else {
      if (watch.targetPrice != null && snapshot.price <= watch.targetPrice) {
        alertType = 'target_hit';
        previousPrice = historicalMin ?? undefined;
      } else if (
        historicalMin !== null &&
        snapshot.price < historicalMin &&
        historicalMin - snapshot.price >= MIN_ABS_DROP
      ) {
        alertType = 'price_drop';
        previousPrice = historicalMin;
      }
    }

    if (alertType) {
      alertFares.push({ snapshot, alertType, previousPrice });
    }
  }

  // Send ONE consolidated notification for all qualifying fares
  if (alertFares.length > 0) {
    try {
      const result = await sendConsolidatedAlert({ watch, prefs, fares: alertFares });

      // Save to notifications table for dashboard history
      if (result) {
        await db.insert(notifications).values({
          watchId: watch.id,
          subject: result.subject,
          body: result.body,
          fareCount: alertFares.length,
          lowestPrice: Math.min(...alertFares.map(f => f.snapshot.price)),
        });
      }

      // Mark each snapshot as alerted for dedup purposes
      await db.insert(alertsSent).values(
        alertFares.map(({ snapshot, alertType }) => ({
          watchId: watch.id,
          snapshotId: snapshot.id,
          alertType,
        }))
      );

      console.log(`Sent 1 consolidated alert for watch ${watchId}: ${alertFares.length} fares`);
    } catch (err) {
      console.error(`Failed to send alert for watch ${watchId}:`, err);
    }
  }

  console.log(`Watch ${watchId} done: ${inserted.length} fares stored.`);
}

export async function checkAllWatches() {
  const activeWatches = await db
    .select()
    .from(watches)
    .where(and(
      eq(watches.active, true),
      gte(watches.travelDate, new Date().toISOString().slice(0, 10))
    ));

  console.log(`Running checks for ${activeWatches.length} active watches...`);
  for (const watch of activeWatches) {
    await checkWatch(watch.id);
  }
}
