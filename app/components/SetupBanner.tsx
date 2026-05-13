export default function SetupBanner({ missing }: { missing: ('email' | 'ntfy')[] }) {
  if (!missing.length) return null;

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 mb-6 flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-medium text-amber-900">Finish setting up notifications</p>
        <p className="text-xs text-amber-700 mt-0.5">
          {missing.includes('ntfy') && 'Push notifications not configured. '}
          {missing.includes('email') && 'No email set. '}
          You won't receive alerts until this is done.
        </p>
      </div>
      <a
        href="/settings"
        className="shrink-0 text-sm font-medium bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg transition-colors"
      >
        Set up →
      </a>
    </div>
  );
}
