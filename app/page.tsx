import { UserButton } from '@clerk/nextjs';
import { auth } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { userPreferences } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { getWatchesWithFares } from '@/lib/db/queries';
import AddWatchForm from './components/AddWatchForm';
import WatchCard from './components/WatchCard';
import CheckAllButton from './components/CheckAllButton';
import SetupBanner from './components/SetupBanner';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const { userId } = await auth();
  if (!userId) return null;

  const prefs = await db.query.userPreferences.findFirst({
    where: eq(userPreferences.userId, userId),
  });

  const missing: ('email' | 'ntfy')[] = [];
  if (!prefs?.notifyEmail) missing.push('email');
  if (!prefs?.ntfyTopic) missing.push('ntfy');

  const watches = await getWatchesWithFares(userId);
  const active = watches.filter((w) => w.active);
  const inactive = watches.filter((w) => !w.active);
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 py-10">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">CommuteTracker</h1>
            <p className="text-sm text-gray-500 mt-0.5">Amtrak fare watcher — checks every 10 minutes</p>
          </div>
          <div className="flex items-center gap-3">
            <CheckAllButton />
            <a href="/settings" className="text-sm text-gray-500 hover:text-gray-800 transition-colors">Settings</a>
            <UserButton />
          </div>
        </div>

        <SetupBanner missing={missing} />

        {/* Add watch form */}
        <div className="mb-8">
          <AddWatchForm />
        </div>

        {/* Active watches */}
        {active.length > 0 && (
          <section className="mb-8">
            <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
              Active ({active.length})
            </h2>
            <div className="space-y-4">
              {active.map((w) => <WatchCard key={w.id} watch={w} />)}
            </div>
          </section>
        )}

        {/* Empty state */}
        {active.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-4xl mb-3">🚆</p>
            <p className="text-sm">No active watches. Add one above to start tracking fares.</p>
          </div>
        )}

        {/* Inactive watches */}
        {inactive.length > 0 && (
          <section>
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
              Inactive ({inactive.length})
            </h2>
            <div className="space-y-4">
              {inactive.map((w) => <WatchCard key={w.id} watch={w} />)}
            </div>
          </section>
        )}

      </div>
    </div>
  );
}
