'use client';

import { useTransition } from 'react';
import { triggerCheck } from '../actions';

export default function CheckAllButton() {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      onClick={() => startTransition(() => triggerCheck())}
      disabled={isPending}
      className="text-sm border border-gray-300 hover:border-blue-400 hover:text-blue-600 text-gray-600 rounded-lg px-4 py-2 transition-colors disabled:opacity-50"
    >
      {isPending ? 'Checking all…' : 'Check all now'}
    </button>
  );
}
