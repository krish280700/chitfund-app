'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRequireAuth } from '@/lib/useRequireAuth';
import Navbar from '@/app/components/Navbar';
import Spinner from '@/app/components/Spinner';
import Badge from '@/app/components/Badge';
import { fetchWithRetry } from '@/lib/fetchWithRetry';

function formatINR(value) {
  return Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
}

function StatCard({ label, value, sub }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 px-4 sm:px-6 py-4 sm:py-5 min-w-0">
      <p className="text-xs sm:text-sm text-slate-500 font-medium truncate">{label}</p>
      <p className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-400">{sub}</p>}
    </div>
  );
}

function EmptyState({ title, description, href, linkLabel }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 sm:py-20 border border-dashed border-slate-300 rounded-xl bg-white">
      <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-4">
        <svg className="w-6 h-6 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 010 3.75H5.625a1.875 1.875 0 010-3.75z" />
        </svg>
      </div>
      <p className="text-sm font-medium text-slate-700">{title}</p>
      {description && <p className="mt-1 text-xs text-slate-400 max-w-xs">{description}</p>}
      {href && (
        <Link
          href={href}
          className="mt-4 inline-block bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors"
        >
          {linkLabel}
        </Link>
      )}
    </div>
  );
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
        fetchWithRetry('/api/chits'),
        fetchWithRetry('/api/users'),
        fetchWithRetry('/api/members'),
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
          fetchWithRetry(`/api/chits/${chit._id}/payments`).then((r) => r.json())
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
        activeChits: chits.filter((c) => c.status === 'active').length,
        totalAdmins: (usersData.data ?? []).length,
        totalMembers: (membersData.data ?? []).length,
        pendingPayments: pendingCount,
        recentChits: chits.slice(0, 5),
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
      const res = await fetchWithRetry('/api/chits');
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

  if (loading || fetching) return <><Navbar /><Spinner /></>;

  if (error) {
    return (
      <>
        <Navbar />
        <main className="max-w-5xl mx-auto px-4 sm:px-6 py-20 text-center">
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
          <div className="space-y-8">
            {/* Stat cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <StatCard label="Total Chits" value={stats.totalChits} sub={`${stats.activeChits} active`} />
              <StatCard label="Total Admins" value={stats.totalAdmins} />
              <StatCard label="Total Members" value={stats.totalMembers} />
              <StatCard label="Pending This Month" value={stats.pendingPayments} />
            </div>

            {/* Recent chits or empty state */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-800">Recent Chits</h2>
                <Link href="/chits" className="text-sm text-teal-600 hover:underline">View all →</Link>
              </div>
              {stats.recentChits.length === 0 ? (
                <EmptyState
                  title="No chits created yet"
                  description="Create your first chit and assign it to an admin to get started."
                  href="/chits/new"
                  linkLabel="+ Create Chit"
                />
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-x-auto bg-white">
                  <table className="min-w-full text-sm">
                    <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                      <tr>
                        <th className="px-4 py-3 text-left">Name</th>
                        <th className="px-4 py-3 text-left">Value</th>
                        <th className="px-4 py-3 text-left">Members</th>
                        <th className="px-4 py-3 text-left">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stats.recentChits.map((chit) => (
                        <tr key={chit._id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-medium text-teal-600">
                            <Link href={`/chits/${chit._id}`} className="hover:underline">{chit.name}</Link>
                          </td>
                          <td className="px-4 py-3 text-slate-600">{formatINR(chit.chitValue)}</td>
                          <td className="px-4 py-3 text-slate-600">{chit.membersCount ?? 0}</td>
                          <td className="px-4 py-3"><Badge status={chit.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Quick actions when everything is empty */}
            {stats.totalChits === 0 && stats.totalAdmins === 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Link href="/users" className="group flex items-start gap-4 bg-white border border-slate-200 rounded-xl p-5 hover:border-teal-300 hover:shadow-sm transition-all">
                  <div className="w-10 h-10 rounded-lg bg-violet-50 flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5 text-violet-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M18 7.5v3m0 0v3m0-3h3m-3 0h-3M13.5 19.5H6.75a.75.75 0 01-.75-.75V6.75A.75.75 0 016.75 6H15a.75.75 0 01.75.75v3" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800 group-hover:text-teal-700">Add Admins</p>
                    <p className="text-xs text-slate-500 mt-0.5">Create admin accounts to manage chits</p>
                  </div>
                </Link>
                <Link href="/chits/new" className="group flex items-start gap-4 bg-white border border-slate-200 rounded-xl p-5 hover:border-teal-300 hover:shadow-sm transition-all">
                  <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800 group-hover:text-teal-700">Create First Chit</p>
                    <p className="text-xs text-slate-500 mt-0.5">Set up a chit and start enrolling members</p>
                  </div>
                </Link>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            {/* Stat cards */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <StatCard label="My Chits" value={stats.chits.length} sub={`${stats.chits.filter(c => c.status === 'active').length} active`} />
              <StatCard label="Total Members" value={stats.totalMembers} />
            </div>

            {/* Chit list or empty state */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-800">My Chits</h2>
                <Link href="/chits" className="text-sm text-teal-600 hover:underline">View all →</Link>
              </div>
              {stats.chits.length === 0 ? (
                <EmptyState
                  title="No chits yet"
                  description="Create your first chit to start managing contributions and members."
                  href="/chits/new"
                  linkLabel="+ Create Chit"
                />
              ) : (
                <div className="border border-slate-200 rounded-xl overflow-x-auto bg-white">
                  <table className="min-w-full text-sm">
                    <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                      <tr>
                        <th className="px-4 py-3 text-left">Chit Name</th>
                        <th className="px-4 py-3 text-left">Value</th>
                        <th className="px-4 py-3 text-left">Monthly</th>
                        <th className="px-4 py-3 text-left">Duration</th>
                        <th className="px-4 py-3 text-left">Members</th>
                        <th className="px-4 py-3 text-left">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stats.chits.map((chit) => (
                        <tr key={chit._id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-medium text-teal-600">
                            <Link href={`/chits/${chit._id}`} className="hover:underline">{chit.name}</Link>
                          </td>
                          <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{formatINR(chit.chitValue)}</td>
                          <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{formatINR(chit.monthlyContribution)}</td>
                          <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{chit.duration} mo</td>
                          <td className="px-4 py-3 text-slate-600">{chit.membersCount ?? 0}</td>
                          <td className="px-4 py-3"><Badge status={chit.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </>
  );
}
