import { auth, currentUser } from '@clerk/nextjs/server';
import { db } from '@/lib/db';
import { userPreferences } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { upsertPreferences } from '../actions';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const { userId } = await auth();
  if (!userId) return null;

  const user = await currentUser();
  const googleEmail = user?.emailAddresses[0]?.emailAddress ?? '';

  const prefs = await db.query.userPreferences.findFirst({
    where: eq(userPreferences.userId, userId),
  });

  // Auto-generate a stable ntfy topic from userId if none set
  const suggestedTopic = `commutetracker-${userId.slice(-8).toLowerCase()}`;
  const currentTopic = prefs?.ntfyTopic ?? suggestedTopic;
  const ntfySubscribeUrl = `https://ntfy.sh/${currentTopic}`;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-xl mx-auto px-4 py-10">
        <div className="mb-6">
          <a href="/" className="text-sm text-blue-600 hover:underline">← Back</a>
        </div>

        <h1 className="text-2xl font-bold text-gray-900 mb-6">Notification settings</h1>

        <form action={upsertPreferences} className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-5">

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              name="notifyEmail"
              type="email"
              defaultValue={prefs?.notifyEmail ?? googleEmail}
              required
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-gray-400 mt-1">Where email alerts will be sent.</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">ntfy topic</label>
            <input
              name="ntfyTopic"
              type="text"
              defaultValue={currentTopic}
              placeholder={suggestedTopic}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-gray-400 mt-1">
              Your personal push notification channel. Keep this private.
            </p>
          </div>

          {/* ntfy setup instructions */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
            <p className="text-sm font-medium text-blue-900">Set up push notifications</p>
            <ol className="text-sm text-blue-800 space-y-2 list-decimal list-inside">
              <li>
                Install ntfy on your phone —{' '}
                <a href="https://apps.apple.com/app/ntfy/id1625396347" target="_blank" rel="noopener noreferrer" className="underline">iOS</a>
                {' / '}
                <a href="https://play.google.com/store/apps/details?id=io.heckel.ntfy" target="_blank" rel="noopener noreferrer" className="underline">Android</a>
              </li>
              <li>
                Tap the link below to subscribe to your topic:
              </li>
            </ol>
            <a
              href={ntfySubscribeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full text-center bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg px-4 py-2.5 transition-colors"
            >
              Subscribe to {currentTopic}
            </a>
            <p className="text-xs text-blue-600">
              This opens ntfy and subscribes you in one tap.
            </p>
          </div>

          <button
            type="submit"
            className="w-full bg-gray-900 hover:bg-gray-700 text-white font-medium text-sm rounded-lg px-4 py-2.5 transition-colors"
          >
            Save settings
          </button>
        </form>
      </div>
    </div>
  );
}
