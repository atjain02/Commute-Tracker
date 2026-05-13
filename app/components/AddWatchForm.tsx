'use client';

import { useRef, useState } from 'react';
import { addWatch } from '../actions';

const STATIONS = [
  { code: 'BOS', name: 'Boston South Station' },
  { code: 'PVD', name: 'Providence' },
  { code: 'NHV', name: 'New Haven' },
  { code: 'NYP', name: 'New York Penn Station' },
  { code: 'EWR', name: 'Newark' },
  { code: 'PHL', name: 'Philadelphia' },
  { code: 'WIL', name: 'Wilmington' },
  { code: 'BAL', name: 'Baltimore' },
  { code: 'BWI', name: 'BWI Airport' },
  { code: 'WAS', name: 'Washington Union Station' },
  { code: 'EXT', name: 'Exton, PA' },
  { code: 'LNC', name: 'Lancaster, PA' },
  { code: 'HAR', name: 'Harrisburg, PA' },
  { code: 'ALB', name: 'Albany-Rensselaer' },
  { code: 'BUF', name: 'Buffalo-Depew' },
];

export default function AddWatchForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    await addWatch(formData);
    formRef.current?.reset();
    setLoading(false);
  }

  return (
    <form ref={formRef} action={handleSubmit} className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Add a watch</h2>

      {/* Station datalist */}
      <datalist id="stations">
        {STATIONS.map((s) => (
          <option key={s.code} value={s.code}>{s.name}</option>
        ))}
      </datalist>

      <div className="grid grid-cols-2 gap-3 mb-3">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">From</label>
          <input
            name="origin"
            list="stations"
            placeholder="EXT"
            required
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm uppercase font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">To</label>
          <input
            name="destination"
            list="stations"
            placeholder="NYP"
            required
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm uppercase font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-3">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Travel date</label>
          <input
            name="travelDate"
            type="date"
            required
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Alert below ($) — optional</label>
          <input
            name="targetPrice"
            type="number"
            min="0"
            step="1"
            placeholder="90"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium text-sm rounded-lg px-4 py-2.5 transition-colors"
      >
        {loading ? 'Adding…' : 'Add watch'}
      </button>
    </form>
  );
}
