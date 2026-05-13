import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { userPreferences } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { sendConsolidatedAlert } from '@/lib/notify';
import type { Watch, PriceSnapshot } from '@/lib/db/schema';

export async function POST() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const prefs = await db.query.userPreferences.findFirst({
    where: eq(userPreferences.userId, userId),
  });
  if (!prefs) return NextResponse.json({ error: 'No preferences — go to /settings first' }, { status: 400 });

  const fakeWatch: Watch = {
    id: 0, userId,
    origin: 'EXT', destination: 'NYP',
    travelDate: '2026-05-15', targetPrice: 90,
    active: true, expiresAt: null, createdAt: new Date(),
  };

  const makeSnap = (train: string, route: string, dep: string, arr: string, cls: string, fam: string, price: number): PriceSnapshot => ({
    id: 0, watchId: 0, trainNumber: train, routeName: route,
    departureTime: dep, arrivalTime: arr,
    travelClass: cls, fareFamily: fam, price, inventory: null, fetchedAt: new Date(),
  });

  await sendConsolidatedAlert({
    watch: fakeWatch,
    prefs,
    fares: [
      { snapshot: makeSnap('640', 'Keystone Service', '2026-05-15T06:10:00', '2026-05-15T08:33:00', 'Coach', 'VLU', 87), alertType: 'target_hit', previousPrice: 120 },
      { snapshot: makeSnap('642', 'Keystone Service', '2026-05-15T07:04:00', '2026-05-15T09:26:00', 'Coach', 'VLU', 82), alertType: 'target_hit', previousPrice: 120 },
    ],
  });

  return NextResponse.json({ ok: true, sentTo: prefs.notifyEmail });
}
