'use client';

const styles = {
  paid: 'bg-emerald-100 text-emerald-700',
  pending: 'bg-amber-100 text-amber-700',
  active: 'bg-teal-100 text-teal-700',
  inactive: 'bg-orange-100 text-orange-700',
  completed: 'bg-slate-100 text-slate-600',
  super_admin: 'bg-violet-100 text-violet-700',
  admin: 'bg-teal-100 text-teal-700',
};

const labels = {
  super_admin: 'Super Admin',
  admin: 'Admin',
};

export default function Badge({ status }) {
  const classes = styles[status] ?? 'bg-gray-100 text-gray-600';
  const label = labels[status] ?? status;
  return (
    <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full capitalize ${classes}`}>
      {label}
    </span>
  );
}
