'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useRequireAuth } from '@/lib/useRequireAuth';
import Navbar from '@/app/components/Navbar';
import Spinner from '@/app/components/Spinner';
import Badge from '@/app/components/Badge';
import Modal from '@/app/components/Modal';

function formatINR(value) {
  return Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

// ─── Payment Method Badge ────────────────────────────────────────────────────

const METHOD_STYLES = {
  upi: 'bg-violet-100 text-violet-700',
  cash: 'bg-emerald-100 text-emerald-700',
  bank_transfer: 'bg-blue-100 text-blue-700',
  cheque: 'bg-amber-100 text-amber-700',
};

const METHOD_LABELS = {
  upi: 'UPI',
  cash: 'Cash',
  bank_transfer: 'Bank Transfer',
  cheque: 'Cheque',
};

function PaymentMethodBadge({ method }) {
  if (!method) return <span className="text-slate-400 text-sm">—</span>;
  return (
    <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full ${METHOD_STYLES[method] ?? 'bg-slate-100 text-slate-600'}`}>
      {METHOD_LABELS[method] ?? method}
    </span>
  );
}

// ─── Members Tab ────────────────────────────────────────────────────────────

function MembersTab({ chit, onChitUpdate }) {
  const { id } = useParams();
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [candidates, setCandidates] = useState([]);
  const [selected, setSelected] = useState(null);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');
  const [removeError, setRemoveError] = useState('');
  const debounceRef = useRef(null);

  function handleSearch(e) {
    const val = e.target.value;
    setSearch(val);
    clearTimeout(debounceRef.current);
    if (!val.trim()) { setCandidates([]); return; }
    debounceRef.current = setTimeout(async () => {
      const res = await fetch(`/api/members?search=${encodeURIComponent(val)}`);
      const data = await res.json();
      const enrolled = new Set(chit.members.map((m) => m._id.toString()));
      setCandidates((data.data ?? []).filter((m) => !enrolled.has(m._id)));
    }, 300);
  }

  async function handleAdd() {
    if (!selected) return;
    setAdding(true);
    setAddError('');
    const res = await fetch(`/api/chits/${id}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ memberId: selected._id }),
    });
    const data = await res.json();
    setAdding(false);
    if (res.ok) {
      onChitUpdate(data.data);
      setModalOpen(false);
      setSearch('');
      setSelected(null);
      setCandidates([]);
      setAddError('');
    } else {
      setAddError(data.message || 'Could not add member.');
    }
  }

  async function handleRemove(member) {
    setRemoveError('');
    const res = await fetch(`/api/chits/${id}/members/${member._id}`, { method: 'DELETE' });
    if (res.ok) {
      const updated = { ...chit, members: chit.members.filter((m) => m._id !== member._id) };
      onChitUpdate(updated);
    } else {
      const data = await res.json();
      setRemoveError(data.message || 'Could not remove member.');
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-semibold text-gray-800">Enrolled Members</h2>
        {chit.status === 'active' && (
          <button
            onClick={() => setModalOpen(true)}
            className="bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium rounded-lg px-3 py-1.5 transition-colors"
          >
            + Add Member
          </button>
        )}
      </div>

      {removeError && (
        <p className="text-sm text-red-600 mb-3">{removeError}</p>
      )}

      {chit.members.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-slate-300 rounded-xl">
          <p className="text-sm text-slate-500">No members enrolled yet.</p>
        </div>
      ) : (
        <div className="border border-slate-200 rounded-xl overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Phone</th>
                <th className="px-4 py-3 text-left">City</th>
                <th className="px-4 py-3 text-left">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {chit.members.map((m) => (
                <tr key={m._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">{m.name}</td>
                  <td className="px-4 py-3 text-slate-600">{m.phone}</td>
                  <td className="px-4 py-3 text-slate-600">{m.address?.city || '—'}</td>
                  <td className="px-4 py-3">
                    {chit.status === 'active' && (
                      <button
                        onClick={() => handleRemove(m)}
                        className="text-red-500 hover:underline text-sm"
                      >
                        Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setSearch(''); setSelected(null); setCandidates([]); setAddError(''); }}
        title="Add Member"
      >
        <div className="space-y-4">
          <input
            type="text"
            placeholder="Search members by name or phone…"
            value={search}
            onChange={handleSearch}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          />

          {candidates.length > 0 && (
            <ul className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-48 overflow-y-auto">
              {candidates.map((c) => (
                <li
                  key={c._id}
                  onClick={() => { setSelected(c); setAddError(''); }}
                  className={`px-4 py-2.5 cursor-pointer text-sm hover:bg-teal-50 ${selected?._id === c._id ? 'bg-teal-50 text-teal-700 font-medium' : 'text-slate-700'}`}
                >
                  {c.name} — {c.phone}
                </li>
              ))}
            </ul>
          )}

          {selected && (
            <p className="text-sm text-slate-600">
              Selected: <span className="font-medium text-slate-900">{selected.name}</span>
            </p>
          )}

          {addError && (
            <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 px-4 py-3">
              <svg className="w-4 h-4 text-red-500 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              </svg>
              <p className="text-sm text-red-700">{addError}</p>
            </div>
          )}

          <div className="flex justify-end">
            <button
              onClick={handleAdd}
              disabled={!selected || adding}
              className="bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors"
            >
              {adding ? 'Adding…' : 'Confirm'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ─── Payments Tab ────────────────────────────────────────────────────────────

function PaymentsTab({ chit }) {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [fetching, setFetching] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [selected, setSelected] = useState(null); // { payment, month }
  const [payModal, setPayModal] = useState(false);
  const [amount, setAmount] = useState('');
  const [paidOn, setPaidOn] = useState(today());
  const [paymentMethod, setPaymentMethod] = useState('');
  const [methodError, setMethodError] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchPayments = useCallback(async () => {
    setFetching(true);
    setFetchError('');
    try {
      const res = await fetch(`/api/chits/${id}/payments`);
      if (!res.ok) throw new Error('Failed to load payments');
      const json = await res.json();
      setData(json.data ?? null);
    } catch (err) {
      setFetchError(err.message || 'Failed to load payments.');
    } finally {
      setFetching(false);
    }
  }, [id]);

  useEffect(() => { fetchPayments(); }, [fetchPayments]);

  function openCell(payment, month) {
    setSelected({ payment, month });
    setAmount(String(payment?.amount ?? chit.monthlyContribution));
    setPaidOn(payment?.paidOn ? payment.paidOn.slice(0, 10) : today());
    setPaymentMethod(payment?.paymentMethod ?? '');
    setMethodError('');
    setNotes(payment?.notes ?? '');
    setPayModal(true);
  }

  async function handleMarkPaid() {
    if (!selected?.payment) return;
    if (!paymentMethod) {
      setMethodError('Please select a payment method.');
      return;
    }
    setMethodError('');
    setSaving(true);
    await fetch(`/api/payments/${selected.payment._id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'paid', amount: Number(amount), paidOn, paymentMethod, notes }),
    });
    setSaving(false);
    setPayModal(false);
    fetchPayments();
  }

  if (fetching) return <Spinner />;

  if (fetchError) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 text-sm">{fetchError}</p>
      </div>
    );
  }

  if (!data) return null;

  const { members, months, payments } = data;

  return (
    <div>
      <h2 className="text-base font-semibold text-gray-800 mb-4">Payment Grid</h2>

      {members.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-slate-300 rounded-xl">
          <p className="text-sm text-slate-500">No members enrolled yet.</p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-4 py-3 text-left whitespace-nowrap sticky left-0 bg-slate-50 z-10">Member</th>
                {months.map((m) => (
                  <th key={m} className="px-3 py-3 text-center whitespace-nowrap">Mo {m}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {members.map((member) => (
                <tr key={member._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap sticky left-0 bg-white">
                    {member.name}
                  </td>
                  {months.map((month) => {
                    const payment = payments[member._id]?.[month];
                    return (
                      <td key={month} className="px-3 py-3 text-center">
                        <button
                          onClick={() => openCell(payment, month)}
                          className="focus:outline-none"
                          disabled={!payment}
                        >
                          <Badge status={payment?.status ?? 'pending'} />
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Payment modal — read-only for paid, editable for pending */}
      <Modal
        isOpen={payModal}
        onClose={() => setPayModal(false)}
        title={selected?.payment?.status === 'paid' ? 'Payment Details' : `Mark Month ${selected?.month} as Paid`}
      >
        {selected?.payment?.status === 'paid' ? (
          <div className="space-y-3 text-sm">
            <div><span className="text-slate-500">Amount:</span> <span className="font-medium">{formatINR(selected.payment.amount)}</span></div>
            <div><span className="text-slate-500">Paid On:</span> <span className="font-medium">{selected.payment.paidOn ? new Date(selected.payment.paidOn).toLocaleDateString('en-IN') : '—'}</span></div>
            <div className="flex items-center gap-2">
              <span className="text-slate-500">Payment Method:</span>
              <PaymentMethodBadge method={selected.payment.paymentMethod} />
            </div>
            <div><span className="text-slate-500">Notes:</span> <span className="font-medium">{selected.payment.notes || '—'}</span></div>
            <div><span className="text-slate-500">Recorded By:</span> <span className="font-medium">{selected.payment.recordedBy || '—'}</span></div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Amount (₹)</label>
              <input
                type="number"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Paid On</label>
              <input
                type="date"
                value={paidOn}
                onChange={(e) => setPaidOn(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Payment Method <span className="text-red-500">*</span>
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => { setPaymentMethod(e.target.value); setMethodError(''); }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              >
                <option value="">Select method</option>
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="cheque">Cheque</option>
              </select>
              {methodError && <p className="mt-1 text-xs text-red-500">{methodError}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Notes <span className="text-slate-400 font-normal">(optional)</span></label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent resize-none"
              />
            </div>
            <div className="flex justify-end">
              <button
                onClick={handleMarkPaid}
                disabled={saving}
                className="bg-green-600 hover:bg-green-700 disabled:opacity-60 text-white text-sm font-medium rounded-lg px-4 py-2 transition-colors"
              >
                {saving ? 'Saving…' : 'Mark as Paid'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function ChitDetailPage() {
  const { user, loading } = useRequireAuth();
  const { id } = useParams();
  const router = useRouter();
  const [chit, setChit] = useState(null);
  const [fetching, setFetching] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('members');
  const [actionError, setActionError] = useState('');
  const [actioning, setActioning] = useState(false);

  useEffect(() => {
    if (!user) return;
    fetch(`/api/chits/${id}`)
      .then(async (r) => {
        if (r.status === 403) { setAccessDenied(true); return null; }
        if (!r.ok) throw new Error('Failed to load chit');
        return r.json();
      })
      .then((data) => { if (data) setChit(data.data ?? null); })
      .catch((err) => setError(err.message || 'Failed to load chit.'))
      .finally(() => setFetching(false));
  }, [user, id]);

  async function handleStatusChange(newStatus) {
    setActioning(true);
    setActionError('');
    const res = await fetch(`/api/chits/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    });
    const data = await res.json();
    setActioning(false);
    if (res.ok) setChit(data.data);
    else setActionError(data.message || 'Failed to update status.');
  }

  async function handleDelete() {
    if (!confirm(`Delete chit "${chit.name}"? All payment records will also be deleted. This cannot be undone.`)) return;
    setActioning(true);
    const res = await fetch(`/api/chits/${id}`, { method: 'DELETE' });
    setActioning(false);
    if (res.ok) router.replace('/chits');
    else {
      const data = await res.json();
      setActionError(data.message || 'Failed to delete chit.');
    }
  }

  if (loading || fetching) return <><Navbar /><Spinner /></>;

  if (accessDenied) {
    return (
      <>
        <Navbar />
        <main className="max-w-3xl mx-auto px-6 py-20 text-center space-y-4">
          <p className="text-lg font-semibold text-slate-800">Access Denied</p>
          <p className="text-sm text-slate-500">You do not manage this chit.</p>
          <button
            onClick={() => router.replace('/chits')}
            className="text-sm text-teal-600 hover:underline"
          >
            ← Back to Chits
          </button>
        </main>
      </>
    );
  }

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

  if (!chit) {
    return (
      <>
        <Navbar />
        <main className="max-w-3xl mx-auto px-6 py-20 text-center">
          <p className="text-slate-500 text-sm">Chit not found.</p>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">

        {/* Header card */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6">
          <div className="flex items-start justify-between mb-4 gap-3 flex-wrap">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-bold text-slate-900">{chit.name}</h1>
              <Badge status={chit.status} />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {chit.status === 'active' && (
                <button
                  onClick={() => handleStatusChange('inactive')}
                  disabled={actioning}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg border border-orange-300 text-orange-600 hover:bg-orange-50 disabled:opacity-50 transition-colors"
                >
                  Mark Inactive
                </button>
              )}
              {chit.status === 'inactive' && (
                <button
                  onClick={() => handleStatusChange('active')}
                  disabled={actioning}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg border border-teal-300 text-teal-600 hover:bg-teal-50 disabled:opacity-50 transition-colors"
                >
                  Mark Active
                </button>
              )}
              {chit.status !== 'completed' && (
                <button
                  onClick={() => handleStatusChange('completed')}
                  disabled={actioning}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors"
                >
                  Mark Completed
                </button>
              )}
              <button
                onClick={handleDelete}
                disabled={actioning}
                className="text-xs font-medium px-3 py-1.5 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-50 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
          {actionError && <p className="text-xs text-red-500 mb-3">{actionError}</p>}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-500 font-medium">Chit Value</p>
              <p className="mt-0.5 font-semibold text-slate-900">{formatINR(chit.chitValue)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Duration</p>
              <p className="mt-0.5 font-semibold text-slate-900">{chit.duration} months</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Monthly Contribution</p>
              <p className="mt-0.5 font-semibold text-slate-900">{formatINR(chit.monthlyContribution)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Max Members</p>
              <p className="mt-0.5 font-semibold text-slate-900">{chit.maxMembers ?? '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">Managed By</p>
              <p className="mt-0.5 font-semibold text-slate-900">{chit.createdBy?.name || '—'}</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-slate-200 flex gap-6">
          {['members', 'payments'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`pb-2 text-sm font-medium capitalize border-b-2 transition-colors ${
                tab === t
                  ? 'border-teal-600 text-teal-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === 'members' ? (
          <MembersTab chit={chit} onChitUpdate={setChit} />
        ) : (
          <PaymentsTab chit={chit} />
        )}
      </main>
    </>
  );
}
