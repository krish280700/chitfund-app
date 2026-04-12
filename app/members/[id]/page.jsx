'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useRequireAuth } from '@/lib/useRequireAuth';
import Navbar from '@/app/components/Navbar';
import Spinner from '@/app/components/Spinner';
import PaymentAccordion from '@/app/components/PaymentAccordion';

function Field({ label, value }) {
  return (
    <div>
      <p className="text-xs text-slate-500 font-medium">{label}</p>
      <p className="text-sm text-slate-900 mt-0.5">{value || '—'}</p>
    </div>
  );
}

function EditForm({ member, onSave, onCancel }) {
  const [form, setForm] = useState({
    name: member.name ?? '',
    phone: member.phone ?? '',
    ecName: member.emergencyContact?.name ?? '',
    ecPhone: member.emergencyContact?.phone ?? '',
    ecRelationship: member.emergencyContact?.relationship ?? '',
    line1: member.address?.line1 ?? '',
    line2: member.address?.line2 ?? '',
    city: member.address?.city ?? '',
    state: member.address?.state ?? '',
    pincode: member.address?.pincode ?? '',
  });
  const [saving, setSaving] = useState(false);

  function set(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name,
      phone: form.phone,
      emergencyContact: { name: form.ecName, phone: form.ecPhone, relationship: form.ecRelationship },
      address: { line1: form.line1, line2: form.line2, city: form.city, state: form.state, pincode: form.pincode },
    };
    const res = await fetch(`/api/members/${member._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    setSaving(false);
    if (res.ok) {
      const data = await res.json();
      onSave(data.data);
    }
  }

  const input = (key, type = 'text') => (
    <input
      type={type}
      value={form[key]}
      onChange={(e) => set(key, e.target.value)}
      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
    />
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label className="text-xs text-slate-500 font-medium">Name *</label>{input('name')}</div>
        <div><label className="text-xs text-slate-500 font-medium">Phone *</label>{input('phone', 'tel')}</div>
      </div>

      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Emergency Contact</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div><label className="text-xs text-slate-500 font-medium">Name</label>{input('ecName')}</div>
          <div><label className="text-xs text-slate-500 font-medium">Phone</label>{input('ecPhone', 'tel')}</div>
          <div><label className="text-xs text-slate-500 font-medium">Relationship</label>{input('ecRelationship')}</div>
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Address</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label className="text-xs text-slate-500 font-medium">Line 1</label>{input('line1')}</div>
          <div><label className="text-xs text-slate-500 font-medium">Line 2</label>{input('line2')}</div>
          <div><label className="text-xs text-slate-500 font-medium">City</label>{input('city')}</div>
          <div><label className="text-xs text-slate-500 font-medium">State</label>{input('state')}</div>
          <div><label className="text-xs text-slate-500 font-medium">Pincode</label>{input('pincode')}</div>
        </div>
      </div>

      <div className="flex gap-3 justify-end pt-1">
        <button type="button" onClick={onCancel} className="text-sm text-slate-500 hover:text-slate-700">
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors"
        >
          {saving ? 'Saving…' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
}

export default function MemberDetailPage() {
  const { user, loading } = useRequireAuth();
  const { id } = useParams();
  const [member, setMember] = useState(null);
  const [payments, setPayments] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      fetch(`/api/members/${id}`).then((r) => {
        if (!r.ok) throw new Error('Failed to load member');
        return r.json();
      }),
      fetch(`/api/members/${id}/payments`).then((r) => {
        if (!r.ok) throw new Error('Failed to load payments');
        return r.json();
      }),
    ])
      .then(([mData, pData]) => {
        setMember(mData.data ?? null);
        setPayments(pData.data ?? []);
      })
      .catch((err) => setError(err.message || 'Failed to load member.'))
      .finally(() => setFetching(false));
  }, [user, id]);

  if (loading || fetching) return <><Navbar /><Spinner /></>;

  if (error) {
    return (
      <>
        <Navbar />
        <main className="max-w-3xl mx-auto px-6 py-20 text-center">
          <p className="text-red-500 text-sm">{error}</p>
        </main>
      </>
    );
  }

  if (!member) {
    return (
      <>
        <Navbar />
        <main className="max-w-3xl mx-auto px-6 py-20 text-center">
          <p className="text-slate-500 text-sm">Member not found.</p>
        </main>
      </>
    );
  }

  const ec = member.emergencyContact ?? {};
  const addr = member.address ?? {};

  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">

        {/* Profile Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-start justify-between mb-5">
            <div>
              <h1 className="text-xl font-bold text-slate-900">{member.name}</h1>
              <p className="text-sm text-slate-500">{member.phone}</p>
            </div>
            {!editing && (
              <button
                onClick={() => setEditing(true)}
                className="text-sm text-teal-600 hover:underline font-medium"
              >
                Edit
              </button>
            )}
          </div>

          {editing ? (
            <EditForm
              member={member}
              onSave={(updated) => { setMember(updated); setEditing(false); }}
              onCancel={() => setEditing(false)}
            />
          ) : (
            <div className="space-y-5">
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Emergency Contact</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Field label="Name" value={ec.name} />
                  <Field label="Phone" value={ec.phone} />
                  <Field label="Relationship" value={ec.relationship} />
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Address</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <Field label="Line 1" value={addr.line1} />
                  <Field label="Line 2" value={addr.line2} />
                  <Field label="City" value={addr.city} />
                  <Field label="State" value={addr.state} />
                  <Field label="Pincode" value={addr.pincode} />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Payment History */}
        <div>
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Payment History</h2>
          <PaymentAccordion chitPayments={payments} />
        </div>
      </main>
    </>
  );
}
