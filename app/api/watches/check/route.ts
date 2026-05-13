import { NextRequest, NextResponse } from 'next/server';
import { checkWatch, checkAllWatches } from '@/lib/watcher';

// POST /api/watches/check          — check all active watches now
// POST /api/watches/check?id=3     — check a specific watch now
export async function POST(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id');

  if (id) {
    const watchId = parseInt(id);
    if (isNaN(watchId)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });
    await checkWatch(watchId);
    return NextResponse.json({ ok: true, checked: watchId });
  }

  await checkAllWatches();
  return NextResponse.json({ ok: true, checked: 'all' });
}
