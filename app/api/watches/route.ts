import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { watches } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

const CreateWatchSchema = z.object({
  origin: z.string().length(3).toUpperCase(),
  destination: z.string().length(3).toUpperCase(),
  travelDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  targetPrice: z.number().positive().optional(),
  expiresAt: z.string().datetime().optional(),
});

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const all = await db.select().from(watches).where(eq(watches.userId, userId)).orderBy(watches.travelDate);
  return NextResponse.json(all);
}

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const parsed = CreateWatchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { origin, destination, travelDate, targetPrice, expiresAt } = parsed.data;

  const [created] = await db
    .insert(watches)
    .values({
      userId,
      origin,
      destination,
      travelDate,
      targetPrice: targetPrice ?? null,
      expiresAt: expiresAt ? new Date(expiresAt) : new Date(travelDate + 'T23:59:59'),
    })
    .returning();

  return NextResponse.json(created, { status: 201 });
}
