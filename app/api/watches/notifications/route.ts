import { NextRequest, NextResponse } from 'next/server';
import { getNotificationsForWatch } from '@/lib/db/queries';

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('watchId');
  if (!id) return NextResponse.json({ error: 'watchId required' }, { status: 400 });
  const watchId = parseInt(id);
  if (isNaN(watchId)) return NextResponse.json({ error: 'Invalid watchId' }, { status: 400 });
  const notifs = await getNotificationsForWatch(watchId);
  return NextResponse.json(notifs);
}
