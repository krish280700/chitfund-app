'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRequireAuth } from '@/lib/useRequireAuth';
import Navbar from '@/app/components/Navbar';
import Spinner from '@/app/components/Spinner';
import Modal from '@/app/components/Modal';

const EMPTY_FORM = {
  name: '',
  phone: '',
  ecName: '',
  ecPhone: '',
  ecRelationship: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  pincode: '',
};

function toPayload(form) {
  return {
    name: form.name,
    phone: form.phone,
    emergencyContact: {
      name: form.ecName,
      phone: form.ecPhone,
      relationship: form.ecRelationship,
    },
    address: {
      line1: form.line1,
      line2: form.line2,
      city: form.city,
      state: form.state,
      pincode: form.pincode,
    },
  };
}

function fromMember(m) {
  return {
    name: m.name ?? '',
    phone: m.phone ?? '',
    ecName: m.emergencyContact?.name ?? '',
    ecPhone: m.emergencyContact?.phone ?? '',
    ecRelationship: m.emergencyContact?.relationship ?? '',
    line1: m.address?.line1 ?? '',
    line2: m.address?.line2 ?? '',
    city: m.address?.city ?? '',
    state: m.address?.state ?? '',
    pincode: m.address?.pincode ?? '',
  };
}

function MemberForm({ form, onChange, onSubmit, submitting }) {
  const field = (label, key, type = 'text', required = false) => (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      <input
        type={type}
        required={required}
        value={form[key]}
        onChange={(e) => onChange(key, e.target.value)}
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
      />
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {field('Name', 'name', 'text', true)}
        {field('Phone', 'phone', 'tel', true)}
      </div>

      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide pt-1">Emergency Contact</p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {field('Name', 'ecName')}
        {field('Phone', 'ecPhone', 'tel')}
        {field('Relationship', 'ecRelationship')}
      </div>

      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide pt-1">Address</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {field('Line 1', 'line1')}
        {field('Line 2', 'line2')}
        {field('City', 'city')}
        {field('State', 'state')}
        {field('Pincode', 'pincode')}
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors"
        >
          {submitting ? 'Saving…' : 'Save'}
        </button>
      </div>
    </form>
  );
}

export default function MembersPage() {
  const { user, loading } = useRequireAuth();
  const [members, setMembers] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null); // member object or null
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState('');
  const [fetchError, setFetchError] = useState('');
  const debounceRef = useRef(null);

  const canManage =
    user?.role === 'super_admin' ||
    (Array.isArray(user?.permissions) && user.permissions.includes('manage_members'));

  const fetchMembers = useCallback(async (q = '') => {
    setFetching(true);
    setFetchError('');
    try {
      const url = q ? `/api/members?search=${encodeURIComponent(q)}` : '/api/members';
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to load members');
      const data = await res.json();
      setMembers(data.data ?? []);
    } catch (err) {
      setFetchError(err.message || 'Failed to load members.');
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    if (user && canManage) fetchMembers();
  }, [user, canManage, fetchMembers]);

  function handleSearchChange(e) {
    const val = e.target.value;
    setSearch(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchMembers(val), 300);
  }

  function openAdd() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(member) {
    setEditing(member);
    setForm(fromMember(member));
    setModalOpen(true);
  }

  function handleFormChange(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    const payload = toPayload(form);
    const url = editing ? `/api/members/${editing._id}` : '/api/members';
    const method = editing ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    setSubmitting(false);
    if (res.ok) {
      setModalOpen(false);
      fetchMembers(search);
    }
  }

  async function handleDelete(member) {
    if (!confirm(`Delete ${member.name}? This cannot be undone.`)) return;
    const res = await fetch(`/api/members/${member._id}`, { method: 'DELETE' });
    if (res.ok) {
      fetchMembers(search);
    } else {
      const data = await res.json();
      showToast(data.message || 'Could not delete member.');
    }
  }

  function showToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  }

  if (loading) return <><Navbar /><Spinner /></>;

  if (!canManage) {
    return (
      <>
        <Navbar />
        <main className="max-w-3xl mx-auto px-6 py-20 text-center">
          <p className="text-slate-500 text-sm">Access denied. You do not have permission to manage members.</p>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar />

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-red-600 text-white text-sm px-5 py-2.5 rounded-lg shadow-lg z-50">
          {toast}
        </div>
      )}

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Members</h1>
          <button
            onClick={openAdd}
            className="bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors"
          >
            + Add Member
          </button>
        </div>

        <div className="mb-4">
          <input
            type="text"
            placeholder="Search by name or phone…"
            value={search}
            onChange={handleSearchChange}
            className="w-full sm:max-w-sm rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          />
        </div>

        {fetching ? (
          <Spinner />
        ) : fetchError ? (
          <div className="text-center py-16">
            <p className="text-red-500 text-sm">{fetchError}</p>
          </div>
        ) : members.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-slate-300 rounded-xl">
            <p className="text-slate-500 text-sm">No members found.</p>
          </div>
        ) : (
          <div className="border border-slate-200 rounded-xl overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <tr>
                  <th className="px-4 py-3 text-left">Name</th>
                  <th className="px-4 py-3 text-left">Phone</th>
                  <th className="px-4 py-3 text-left">City</th>
                  <th className="px-4 py-3 text-left">Created By</th>
                  <th className="px-4 py-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {members.map((m) => (
                  <tr key={m._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-teal-600 hover:underline">
                      <Link href={`/members/${m._id}`}>{m.name}</Link>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{m.phone}</td>
                    <td className="px-4 py-3 text-slate-600">{m.address?.city || '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{m.createdBy?.name || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-3">
                        <button
                          onClick={() => openEdit(m)}
                          className="text-teal-600 hover:underline text-sm"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(m)}
                          className="text-red-500 hover:underline text-sm"
                        >
                          Delete
                        </button>
                      </div>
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
        title={editing ? 'Edit Member' : 'Add Member'}
      >
        <MemberForm
          form={form}
          onChange={handleFormChange}
          onSubmit={handleSubmit}
          submitting={submitting}
        />
      </Modal>
    </>
  );
}
