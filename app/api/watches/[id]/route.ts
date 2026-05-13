import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { watches } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

// DELETE /api/watches/:id — deactivate a watch
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const watchId = parseInt(id);
  if (isNaN(watchId)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });

  const [updated] = await db
    .update(watches)
    .set({ active: false })
    .where(eq(watches.id, watchId))
    .returning();

  if (!updated) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(updated);
}

// GET /api/watches/:id — get a single watch
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const watchId = parseInt(id);
  if (isNaN(watchId)) return NextResponse.json({ error: 'Invalid id' }, { status: 400 });

  const watch = await db.query.watches.findFirst({
    where: eq(watches.id, watchId),
  });

  if (!watch) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  return NextResponse.json(watch);
}
