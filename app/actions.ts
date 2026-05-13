'use server';

import { revalidatePath } from 'next/cache';
import { auth, currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { watches, userPreferences } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { checkWatch, checkAllWatches } from '@/lib/watcher';

async function requireAuth() {
  const { userId } = await auth();
  if (!userId) throw new Error('Unauthorized');
  return userId;
}

// Upsert preferences — called on first login and from settings page
export async function upsertPreferences(formData: FormData) {
  const userId = await requireAuth();
  const user = await currentUser();

  const ntfyTopic = (formData.get('ntfyTopic') as string | null)?.trim() || null;
  const notifyEmail = (formData.get('notifyEmail') as string | null)?.trim()
    ?? user?.emailAddresses[0]?.emailAddress
    ?? '';

  await db
    .insert(userPreferences)
    .values({ userId, notifyEmail, ntfyTopic })
    .onConflictDoUpdate({
      target: userPreferences.userId,
      set: { notifyEmail, ntfyTopic, updatedAt: new Date() },
    });

  revalidatePath('/');
}

export async function addWatch(formData: FormData) {
  const userId = await requireAuth();

  const origin = (formData.get('origin') as string).toUpperCase().trim();
  const destination = (formData.get('destination') as string).toUpperCase().trim();
  const travelDate = formData.get('travelDate') as string;
  const targetPriceRaw = formData.get('targetPrice') as string;
  const targetPrice = targetPriceRaw ? parseFloat(targetPriceRaw) : null;

  await db.insert(watches).values({
    userId,
    origin,
    destination,
    travelDate,
    targetPrice,
    expiresAt: new Date(travelDate + 'T23:59:59'),
  });

  revalidatePath('/');
}

export async function deactivateWatch(watchId: number) {
  const userId = await requireAuth();
  // Verify ownership before deactivating
  await db
    .update(watches)
    .set({ active: false })
    .where(eq(watches.id, watchId) && eq(watches.userId, userId));
  revalidatePath('/');
}

export async function triggerCheck(watchId?: number) {
  await requireAuth();
  if (watchId) {
    await checkWatch(watchId);
  } else {
    await checkAllWatches();
  }
  revalidatePath('/');
}
