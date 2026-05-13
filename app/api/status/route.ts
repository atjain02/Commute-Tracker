import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { watches, priceSnapshots } from '@/lib/db/schema';
import { eq, count, max } from 'drizzle-orm';

export async function GET() {
  try {
    const [activeWatches] = await db
      .select({ count: count() })
      .from(watches)
      .where(eq(watches.active, true));

    const [lastCheck] = await db
      .select({ at: max(priceSnapshots.fetchedAt) })
      .from(priceSnapshots);

    return NextResponse.json({
      ok: true,
      db: 'connected',
      activeWatches: activeWatches.count,
      lastCheck: lastCheck.at ?? null,
      scheduler: 'running',
      channels: {
        email: !!process.env.GMAIL_USER,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, db: 'error', error: String(err) },
      { status: 500 }
    );
  }
}
