import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { priceSnapshots } from '@/lib/db/schema';
import { eq, desc } from 'drizzle-orm';

// GET /api/watches/history?watchId=3 — price history for a watch
export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('watchId');
  if (!id) return NextResponse.json({ error: 'watchId required' }, { status: 400 });

  const watchId = parseInt(id);
  if (isNaN(watchId)) return NextResponse.json({ error: 'Invalid watchId' }, { status: 400 });

  const history = await db
    .select()
    .from(priceSnapshots)
    .where(eq(priceSnapshots.watchId, watchId))
    .orderBy(desc(priceSnapshots.fetchedAt))
    .limit(200);

  return NextResponse.json(history);
}
