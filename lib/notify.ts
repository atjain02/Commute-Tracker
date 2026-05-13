import nodemailer from 'nodemailer';
import type { Watch, PriceSnapshot, UserPreferences } from './db/schema';

function getTransporter() {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER!,
      pass: process.env.GMAIL_APP_PASSWORD!,
    },
  });
}

async function sendPush(topic: string, subject: string, body: string, tags: string[]) {
  await fetch(`https://ntfy.sh/${topic}`, {
    method: 'POST',
    headers: {
      Title: subject,
      Priority: 'high',
      Tags: tags.join(','),
      'Content-Type': 'text/plain',
    },
    body,
  });
}

function formatTime(iso: string | null): string {
  if (!iso) return '--';
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'America/New_York',
  });
}

function formatDate(dateStr: string): string {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
  });
}

export type AlertFare = {
  snapshot: PriceSnapshot;
  alertType: 'target_hit' | 'price_drop';
  previousPrice?: number;
};

export function buildConsolidatedMessage(watch: Watch, fares: AlertFare[]): {
  subject: string;
  body: string;
} {
  const targetHits = fares.filter(f => f.alertType === 'target_hit');
  const priceDrops = fares.filter(f => f.alertType === 'price_drop');
  const lowestPrice = Math.min(...fares.map(f => f.snapshot.price));

  const subject = targetHits.length > 0
    ? `${watch.origin}->${watch.destination} ${formatDate(watch.travelDate)}: ${targetHits.length} fare${targetHits.length > 1 ? 's' : ''} below $${watch.targetPrice} (from $${lowestPrice})`
    : `${watch.origin}->${watch.destination} ${formatDate(watch.travelDate)}: price drop to $${lowestPrice}`;

  const lines: string[] = [
    `${watch.origin} -> ${watch.destination} | ${formatDate(watch.travelDate)}`,
    '',
  ];

  if (targetHits.length > 0) {
    lines.push(`Below your $${watch.targetPrice} target:`);
    for (const { snapshot } of targetHits) {
      const inv = snapshot.inventory !== null && snapshot.inventory <= 9
        ? ` (${snapshot.inventory} left)`
        : '';
      lines.push(
        `  Train ${snapshot.trainNumber} ${snapshot.routeName ?? ''}  ${formatTime(snapshot.departureTime)} -> ${formatTime(snapshot.arrivalTime)}  ${snapshot.travelClass}/${snapshot.fareFamily}  $${snapshot.price}${inv}`
      );
    }
  }

  if (priceDrops.length > 0) {
    if (targetHits.length > 0) lines.push('');
    lines.push('Price drops (new lows):');
    for (const { snapshot, previousPrice } of priceDrops) {
      const drop = previousPrice ? ` (was $${previousPrice})` : '';
      lines.push(
        `  Train ${snapshot.trainNumber} ${snapshot.routeName ?? ''}  ${formatTime(snapshot.departureTime)} -> ${formatTime(snapshot.arrivalTime)}  ${snapshot.travelClass}/${snapshot.fareFamily}  $${snapshot.price}${drop}`
      );
    }
  }

  return { subject, body: lines.join('\n') };
}

export async function sendConsolidatedAlert({
  watch,
  prefs,
  fares,
}: {
  watch: Watch;
  prefs: UserPreferences;
  fares: AlertFare[];
}) {
  if (!fares.length) return;

  const { subject, body } = buildConsolidatedMessage(watch, fares);
  const hasTargetHit = fares.some(f => f.alertType === 'target_hit');
  const tags = [hasTargetHit ? 'white_check_mark' : 'chart_with_downwards_trend', 'train'];

  const results = await Promise.allSettled([
    process.env.GMAIL_USER
      ? getTransporter().sendMail({
          from: process.env.GMAIL_USER,
          to: prefs.notifyEmail,
          subject,
          text: body,
        })
      : Promise.resolve(),

    prefs.ntfyTopic
      ? sendPush(prefs.ntfyTopic, subject, body, tags)
      : Promise.resolve(),
  ]);

  for (const result of results) {
    if (result.status === 'rejected') {
      console.error('Notification channel failed:', result.reason);
    }
  }

  return { subject, body };
}
