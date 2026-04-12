'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRequireAuth } from '@/lib/useRequireAuth';
import Navbar from '@/app/components/Navbar';
import Spinner from '@/app/components/Spinner';
import StatCard from '@/app/components/StatCard';

function formatINR(value) {
  return Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
}

export default function DashboardPage() {
  const { user, loading } = useRequireAuth();
  const [stats, setStats] = useState(null);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    user.role === 'super_admin' ? fetchSuperAdminStats() : fetchAdminStats();
  }, [user]);

  async function fetchSuperAdminStats() {
    setFetching(true);
    setError('');
    try {
      const [chitsRes, usersRes, membersRes] = await Promise.all([
        fetch('/api/chits'),
        fetch('/api/users'),
        fetch('/api/members'),
      ]);

      if (!chitsRes.ok || !usersRes.ok || !membersRes.ok) {
        throw new Error('Failed to load dashboard data');
      }

      const [chitsData, usersData, membersData] = await Promise.all([
        chitsRes.json(),
        usersRes.json(),
        membersRes.json(),
      ]);

      const chits = chitsData.data ?? [];
      const currentMonth = new Date().getMonth() + 1;

      const paymentResults = await Promise.all(
        chits.map((chit) =>
          fetch(`/api/chits/${chit._id}/payments`).then((r) => r.json())
        )
      );

      let pendingCount = 0;
      for (const result of paymentResults) {
        const { payments } = result.data ?? {};
        if (!payments) continue;
        for (const memberPayments of Object.values(payments)) {
          const entry = memberPayments[currentMonth];
          if (entry?.status === 'pending') pendingCount++;
        }
      }

      setStats({
        role: 'super_admin',
        totalChits: chits.length,
        totalAdmins: (usersData.data ?? []).length,
        totalMembers: (membersData.data ?? []).length,
        pendingPayments: pendingCount,
      });
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setFetching(false);
    }
  }

  async function fetchAdminStats() {
    setFetching(true);
    setError('');
    try {
      const res = await fetch('/api/chits');
      if (!res.ok) throw new Error('Failed to load dashboard data');
      const data = await res.json();
      const chits = data.data ?? [];
      const totalMembers = chits.reduce((sum, c) => sum + (c.membersCount ?? 0), 0);
      setStats({ role: 'admin', chits, totalMembers });
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setFetching(false);
    }
  }

  if (loading || (fetching && !error)) {
    return (
      <>
        {!loading && <Navbar />}
        <Spinner />
      </>
    );
  }

  if (error) {
    return (
      <>
        <Navbar />
        <main className="max-w-5xl mx-auto px-6 py-20 text-center">
          <p className="text-red-500 text-sm">{error}</p>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Welcome back, {user.name}</p>
        </div>

        {stats.role === 'super_admin' ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <StatCard label="Total Chits" value={stats.totalChits} />
            <StatCard label="Total Admins" value={stats.totalAdmins} />
            <StatCard label="Total Members" value={stats.totalMembers} />
            <StatCard label="Pending Payments (this month)" value={stats.pendingPayments} />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 mb-8">
              <StatCard label="My Chits" value={stats.chits.length} />
              <StatCard label="Total Members" value={stats.totalMembers} />
            </div>

            {stats.chits.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-slate-300 rounded-xl">
                <p className="text-slate-500 text-sm mb-3">You have no chits yet.</p>
                <Link
                  href="/chits"
                  className="inline-block text-sm font-medium text-teal-600 hover:underline"
                >
                  Create your first chit →
                </Link>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                    <tr>
                      <th className="px-4 py-3 text-left">Chit Name</th>
                      <th className="px-4 py-3 text-left">Chit Value</th>
                      <th className="px-4 py-3 text-left">Monthly</th>
                      <th className="px-4 py-3 text-left">Duration</th>
                      <th className="px-4 py-3 text-left">Members</th>
                      <th className="px-4 py-3 text-left">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {stats.chits.map((chit) => (
                      <tr key={chit._id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-900">
                          <Link href={`/chits/${chit._id}`} className="hover:text-teal-600">
                            {chit.name}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{formatINR(chit.chitValue)}</td>
                        <td className="px-4 py-3 text-slate-600">{formatINR(chit.monthlyContribution)}</td>
                        <td className="px-4 py-3 text-slate-600">{chit.duration} months</td>
                        <td className="px-4 py-3 text-slate-600">{chit.membersCount ?? 0}</td>
                        <td className="px-4 py-3 capitalize text-slate-600">{chit.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}
