'use client';

import { useEffect, useState } from 'react';
import { useRequireAuth } from '@/lib/useRequireAuth';
import Navbar from '@/app/components/Navbar';
import Spinner from '@/app/components/Spinner';
import Badge from '@/app/components/Badge';
import Modal from '@/app/components/Modal';

const ALL_PERMISSIONS = [
  { key: 'create_chit', label: 'Create Chit' },
  { key: 'manage_members', label: 'Manage Members' },
  { key: 'record_payment', label: 'Record Payment' },
];

const EMPTY_FORM = {
  name: '',
  email: '',
  password: '',
  role: 'admin',
  permissions: [],
};

// ─── Inline permission checkboxes per row ─────────────────────────────────

function PermissionRow({ user: rowUser, currentUserId }) {
  const [permissions, setPermissions] = useState(rowUser.permissions ?? []);
  const [saving, setSaving] = useState(false);

  async function handleChange(key, checked) {
    const next = checked
      ? [...permissions, key]
      : permissions.filter((p) => p !== key);
    setPermissions(next);
    setSaving(true);
    await fetch(`/api/users/${rowUser._id}/permissions`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ permissions: next }),
    });
    setSaving(false);
  }

  if (rowUser.role === 'super_admin') {
    return <span className="text-xs text-slate-400 italic">All permissions</span>;
  }

  return (
    <div className="flex items-center gap-4 flex-wrap">
      {ALL_PERMISSIONS.map(({ key, label }) => (
        <label key={key} className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer select-none">
          <input
            type="checkbox"
            className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
            checked={permissions.includes(key)}
            onChange={(e) => handleChange(key, e.target.checked)}
            disabled={saving}
          />
          {label}
        </label>
      ))}
      {saving && (
        <span className="text-xs text-slate-400 animate-pulse">Saving…</span>
      )}
    </div>
  );
}

// ─── Add User form ─────────────────────────────────────────────────────────

function AddUserForm({ onSubmit, submitting, error }) {
  const [form, setForm] = useState(EMPTY_FORM);

  function set(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function togglePermission(key, checked) {
    set(
      'permissions',
      checked ? [...form.permissions, key] : form.permissions.filter((p) => p !== key)
    );
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(form); }} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Name <span className="text-red-500">*</span></label>
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Email <span className="text-red-500">*</span></label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1">Password <span className="text-red-500">*</span></label>
        <input
          type="password"
          required
          value={form.password}
          onChange={(e) => set('password', e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-600 mb-1">Role</label>
        <select
          value={form.role}
          onChange={(e) => set('role', e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
        >
          <option value="admin">Admin</option>
          <option value="super_admin">Super Admin</option>
        </select>
      </div>

      {form.role === 'admin' && (
        <div>
          <p className="text-xs font-medium text-slate-600 mb-2">Permissions</p>
          <div className="flex flex-wrap gap-4">
            {ALL_PERMISSIONS.map(({ key, label }) => (
              <label key={key} className="flex items-center gap-1.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                  checked={form.permissions.includes(key)}
                  onChange={(e) => togglePermission(key, e.target.checked)}
                />
                {label}
              </label>
            ))}
          </div>
        </div>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={submitting}
          className="bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors"
        >
          {submitting ? 'Creating…' : 'Create User'}
        </button>
      </div>
    </form>
  );
}

// ─── Page ──────────────────────────────────────────────────────────────────

export default function UsersPage() {
  const { user, loading } = useRequireAuth('super_admin');
  const [users, setUsers] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [deleteError, setDeleteError] = useState('');

  const [fetchError, setFetchError] = useState('');

  function fetchUsers() {
    setFetching(true);
    setFetchError('');
    fetch('/api/users')
      .then((r) => {
        if (!r.ok) throw new Error('Failed to load users');
        return r.json();
      })
      .then((data) => setUsers(data.data ?? []))
      .catch((err) => setFetchError(err.message || 'Failed to load users.'))
      .finally(() => setFetching(false));
  }

  useEffect(() => {
    if (user) fetchUsers();
  }, [user]);

  async function handleCreate(form) {
    setFormError('');
    setSubmitting(true);
    const res = await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setFormError(data.message || 'Failed to create user.');
      return;
    }
    setModalOpen(false);
    fetchUsers();
  }

  async function handleDelete(targetUser) {
    setDeleteError('');
    if (targetUser._id === user?.id) {
      setDeleteError('You cannot delete your own account.');
      return;
    }
    if (!confirm(`Delete user "${targetUser.name}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/users/${targetUser._id}`, { method: 'DELETE' });
    if (res.ok) {
      fetchUsers();
    } else {
      const data = await res.json();
      setDeleteError(data.message || 'Failed to delete user.');
    }
  }

  if (loading || fetching) return <><Navbar /><Spinner /></>;

  if (fetchError) {
    return (
      <>
        <Navbar />
        <main className="max-w-5xl mx-auto px-6 py-20 text-center">
          <p className="text-red-500 text-sm">{fetchError}</p>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Users</h1>
          <button
            onClick={() => { setFormError(''); setModalOpen(true); }}
            className="bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors"
          >
            + Add User
          </button>
        </div>

        {deleteError && (
          <p className="text-sm text-red-600 mb-4">{deleteError}</p>
        )}

        {users.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-slate-300 rounded-xl">
            <p className="text-slate-500 text-sm">No admin users yet.</p>
          </div>
        ) : (
          <div className="border border-slate-200 rounded-xl overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Email</th>
                  <th className="px-4 py-3 text-left">Role</th>
                  <th className="px-4 py-3 text-left">Permissions</th>
                  <th className="px-4 py-3 text-left">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-slate-50 align-middle">
                    <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">{u.name}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{u.email}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge status={u.role} />
                    </td>
                    <td className="px-4 py-4">
                      <PermissionRow user={u} currentUserId={user?.id} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <button
                        onClick={() => handleDelete(u)}
                        className="text-red-500 hover:underline text-sm"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add User"
      >
        <AddUserForm
          onSubmit={handleCreate}
          submitting={submitting}
          error={formError}
        />
      </Modal>
    </>
  );
}
