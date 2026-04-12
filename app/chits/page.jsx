'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useRequireAuth } from '@/lib/useRequireAuth';
import Navbar from '@/app/components/Navbar';
import Spinner from '@/app/components/Spinner';
import Badge from '@/app/components/Badge';
import { fetchWithRetry } from '@/lib/fetchWithRetry';

function formatINR(value) {
  return Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
}

export default function ChitsPage() {
  const { user, loading } = useRequireAuth();
  const router = useRouter();
  const [chits, setChits] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState('');

  const canCreate =
    user?.role === 'super_admin' ||
    (Array.isArray(user?.permissions) && user.permissions.includes('create_chit'));

  function loadChits() {
    setFetching(true);
    setError('');
    fetchWithRetry('/api/chits')
      .then((r) => {
        if (!r.ok) throw new Error('Failed to load chits');
        return r.json();
      })
      .then((data) => setChits(data.data ?? []))
      .catch((err) => setError(err.message || 'Failed to load chits.'))
      .finally(() => setFetching(false));
  }

  useEffect(() => {
    if (!user) return;
    loadChits();
  }, [user]);

  if (loading || fetching) return <><Navbar /><Spinner /></>;

  if (error) {
    return (
      <>
        <Navbar />
        <main className="max-w-5xl mx-auto px-6 py-20 text-center space-y-3">
          <p className="text-red-500 text-sm">{error}</p>
          <button
            onClick={loadChits}
            className="text-sm text-teal-600 hover:underline"
          >
            Try again
          </button>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Chits</h1>
          {canCreate && (
            <button
              onClick={() => router.push('/chits/new')}
              className="bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors"
            >
              + Create Chit
            </button>
          )}
        </div>

        {chits.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-slate-300 rounded-xl">
            <p className="text-slate-500 text-sm">No chits yet.{canCreate && ' Create your first one.'}</p>
          </div>
        ) : (
          <div className="border border-slate-200 rounded-xl overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Chit Value</th>
                  <th className="px-4 py-3 text-left">Duration</th>
                  <th className="px-4 py-3 text-left">Monthly</th>
                  <th className="px-4 py-3 text-left">Members</th>
                  <th className="px-4 py-3 text-left">Status</th>
                  <th className="px-4 py-3 text-left">Managed By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {chits.map((chit) => (
                  <tr
                    key={chit._id}
                    className="hover:bg-slate-50 cursor-pointer"
                    onClick={() => router.push(`/chits/${chit._id}`)}
                  >
                    <td className="px-4 py-3 font-medium text-teal-600">{chit.name}</td>
                    <td className="px-4 py-3 text-slate-600">{formatINR(chit.chitValue)}</td>
                    <td className="px-4 py-3 text-slate-600">{chit.duration} months</td>
                    <td className="px-4 py-3 text-slate-600">{formatINR(chit.monthlyContribution)}</td>
                    <td className="px-4 py-3 text-slate-600">{chit.membersCount ?? 0}</td>
                    <td className="px-4 py-3"><Badge status={chit.status} /></td>
                    <td className="px-4 py-3 text-slate-600">
                      {user?.role === 'super_admin'
                        ? (chit.managedBy?.name ?? '—')
                        : 'You'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  );
}
