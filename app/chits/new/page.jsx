'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useRequireAuth } from '@/lib/useRequireAuth';
import Navbar from '@/app/components/Navbar';
import Spinner from '@/app/components/Spinner';

function formatINR(value) {
  return Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
}

export default function NewChitPage() {
  const { user, loading } = useRequireAuth();
  const router = useRouter();
  const [name, setName] = useState('');
  const [chitValue, setChitValue] = useState('');
  const [duration, setDuration] = useState('');
  const [maxMembers, setMaxMembers] = useState('');
  const [managedBy, setManagedBy] = useState(''); // admin _id; '' = self
  const [admins, setAdmins] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const canCreate =
    user?.role === 'super_admin' ||
    (Array.isArray(user?.permissions) && user.permissions.includes('create_chit'));

  // Super Admin: fetch admin list for "Managed By" dropdown
  useEffect(() => {
    if (user?.role !== 'super_admin') return;
    fetch('/api/users')
      .then((r) => r.json())
      .then((data) => setAdmins(data.data ?? []))
      .catch(() => {});
  }, [user]);

  const monthly =
    chitValue && duration && Number(duration) > 0
      ? Number(chitValue) / Number(duration)
      : 0;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    const body = {
      name,
      chitValue: Number(chitValue),
      duration: Number(duration),
      ...(maxMembers ? { maxMembers: Number(maxMembers) } : {}),
      ...(managedBy ? { managedBy } : {}),
    };

    const res = await fetch('/api/chits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      setError(data.message || 'Failed to create chit.');
      return;
    }

    router.push(`/chits/${data.data._id}`);
  }

  if (loading) return <><Navbar /><Spinner /></>;

  if (!canCreate) {
    router.replace('/chits');
    return null;
  }

  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="flex items-center gap-3 mb-8">
          <button onClick={() => router.push('/chits')} className="text-sm text-slate-500 hover:text-slate-700">
            ← Back
          </button>
          <h1 className="text-2xl font-bold text-slate-900">Create Chit</h1>
        </div>

        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">

          {/* Chit Name — full width */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Chit Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              placeholder="e.g. Gold Chit 2025"
            />
          </div>

          {/* Chit Value + Duration — side by side on sm+ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Chit Value (₹) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                required
                min="1"
                value={chitValue}
                onChange={(e) => setChitValue(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                placeholder="e.g. 120000"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Duration (months) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                required
                min="1"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                placeholder="e.g. 12"
              />
            </div>
          </div>

          {/* Max Members + Managed By — side by side on sm+ */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Max Members
                <span className="ml-1.5 text-xs font-normal text-slate-400">(optional)</span>
              </label>
              <input
                type="number"
                min="1"
                value={maxMembers}
                onChange={(e) => setMaxMembers(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                placeholder="Leave blank for no limit"
              />
            </div>

            {/* Managed By — Super Admin only */}
            {user?.role === 'super_admin' && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Managed By
                  <span className="ml-1.5 text-xs font-normal text-slate-400">(defaults to you)</span>
                </label>
                <select
                  value={managedBy}
                  onChange={(e) => setManagedBy(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                >
                  <option value="">— Super Admin (you) —</option>
                  {admins.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.name} ({a.email})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Live preview */}
          <div className="bg-teal-50 rounded-lg px-4 py-3">
            <p className="text-sm text-teal-700 font-medium">
              Monthly Contribution:{' '}
              <span className="font-bold">{monthly > 0 ? formatINR(monthly) : '—'}</span>
            </p>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex gap-3 justify-end pt-1">
            <button
              type="button"
              onClick={() => router.push('/chits')}
              className="text-sm text-slate-500 hover:text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-5 py-2 transition-colors"
            >
              {submitting ? 'Creating…' : 'Create Chit'}
            </button>
          </div>
        </form>
      </main>
    </>
  );
}
