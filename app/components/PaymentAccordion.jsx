'use client';

import { useState } from 'react';
import Badge from './Badge';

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
  if (!method) return <span className="text-slate-400">—</span>;
  return (
    <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full ${METHOD_STYLES[method] ?? 'bg-slate-100 text-slate-600'}`}>
      {METHOD_LABELS[method] ?? method}
    </span>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatINR(value) {
  return Number(value).toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ─── Single Accordion Item ────────────────────────────────────────────────────

function AccordionItem({ chit, payments, defaultOpen }) {
  const [open, setOpen] = useState(defaultOpen);

  const paid = payments.filter((p) => p.status === 'paid').length;
  const total = payments.length;
  const pct = total > 0 ? Math.round((paid / total) * 100) : 0;

  const sorted = [...payments].sort((a, b) => a.month - b.month);

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-4 px-5 py-4 bg-white hover:bg-slate-50 transition-colors text-left"
      >
        {/* Chit name */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-900 truncate">{chit.name}</p>
          <p className="text-xs text-slate-500 mt-0.5">{chit.duration} months</p>
        </div>

        {/* Counts */}
        <div className="hidden sm:flex items-center gap-4 text-xs shrink-0">
          <span className="text-slate-500">
            <span className="font-medium text-emerald-600">{paid} paid</span>
            {' · '}
            <span className="font-medium text-amber-600">{total - paid} pending</span>
          </span>
        </div>

        {/* Progress */}
        <div className="w-28 shrink-0">
          <p className="text-xs text-slate-500 mb-1 text-right">{paid} / {total}</p>
          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-teal-500 rounded-full transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Chevron */}
        <svg
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Expanded content */}
      <div
        className={`transition-all duration-200 ease-in-out overflow-hidden ${
          open ? 'max-h-[2000px] opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="border-t border-slate-100 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-2.5 text-left">Month</th>
                <th className="px-4 py-2.5 text-left">Amount</th>
                <th className="px-4 py-2.5 text-left">Status</th>
                <th className="px-4 py-2.5 text-left">Method</th>
                <th className="px-4 py-2.5 text-left">Paid On</th>
                <th className="px-4 py-2.5 text-left">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {sorted.map((payment) => {
                const isPaid = payment.status === 'paid';
                return (
                  <tr key={payment._id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 text-slate-700 font-medium">Month {payment.month}</td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {isPaid ? formatINR(payment.amount) : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge status={payment.status} />
                    </td>
                    <td className="px-4 py-2.5">
                      {isPaid
                        ? <PaymentMethodBadge method={payment.paymentMethod} />
                        : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                      {isPaid ? formatDate(payment.paidOn) : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 max-w-xs truncate">
                      {isPaid && payment.notes
                        ? payment.notes
                        : <span className="text-slate-400">—</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ─── Accordion (exported) ─────────────────────────────────────────────────────

export default function PaymentAccordion({ chitPayments }) {
  if (!chitPayments || chitPayments.length === 0) {
    return (
      <div className="text-center py-12 border border-dashed border-slate-300 rounded-xl">
        <p className="text-sm text-slate-500">No payment history yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {chitPayments.map(({ chit, payments }, index) => (
        <AccordionItem
          key={chit._id}
          chit={chit}
          payments={payments}
          defaultOpen={index === 0}
        />
      ))}
    </div>
  );
}
