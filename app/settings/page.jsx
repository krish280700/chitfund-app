'use client';

import { useEffect, useState } from 'react';
import { useRequireAuth } from '@/lib/useRequireAuth';
import Navbar from '@/app/components/Navbar';
import Spinner from '@/app/components/Spinner';

export default function SettingsPage() {
  const { user, loading } = useRequireAuth('super_admin');
  const [limit, setLimit] = useState('');
  const [saved, setSaved] = useState('');
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    fetch('/api/settings')
      .then((r) => r.json())
      .then((data) => {
        setLimit(String(data.data?.max_chits_per_member ?? 2));
      })
      .catch(() => setError('Failed to load settings.'))
      .finally(() => setFetching(false));
  }, [user]);

  async function handleSave() {
    const val = Number(limit);
    if (!Number.isInteger(val) || val < 1) {
      setError('Limit must be a positive integer.');
      return;
    }
    setError('');
    setSaved('');
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'max_chits_per_member', value: val }),
    });
    if (res.ok) {
      setSaved('Saved successfully.');
      setTimeout(() => setSaved(''), 3000);
    } else {
      const data = await res.json();
      setError(data.message || 'Failed to save.');
    }
  }

  if (loading || fetching) return <><Navbar /><Spinner /></>;

  return (
    <>
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
          <p className="mt-1 text-sm text-slate-500">Global configuration managed by Super Admin.</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Max chits per member
            </label>
            <p className="text-xs text-slate-400 mb-3">
              Maximum number of active chits a single member can be enrolled in simultaneously.
            </p>
            <div className="flex items-center gap-3">
              <input
                type="number"
                min="1"
                value={limit}
                onChange={(e) => { setLimit(e.target.value); setSaved(''); setError(''); }}
                className="w-28 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
              <button
                onClick={handleSave}
                className="bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors"
              >
                Save
              </button>
              {saved && <span className="text-sm text-emerald-600 font-medium">{saved}</span>}
              {error && <span className="text-sm text-red-500">{error}</span>}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
