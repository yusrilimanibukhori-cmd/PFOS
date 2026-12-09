import type { LucideIcon } from 'lucide-react';

const iconTones = [
  'bg-teal-50 text-teal-800',
  'bg-slate-100 text-slate-700',
  'bg-sky-50 text-sky-800',
  'bg-amber-50 text-amber-900',
];

export function DashboardMetricCard({ label, value, icon: Icon, index }: { label: string; value: number | string; icon: LucideIcon; index: number }) {
  return <article className="flex min-w-0 flex-col items-start rounded-[20px] border border-[var(--line)] bg-white p-3.5 sm:p-5">
    <span className={`mb-3 grid h-9 w-9 shrink-0 place-items-center rounded-xl ${iconTones[index % iconTones.length]}`}><Icon size={17} aria-hidden="true"/></span>
    <span className="text-[11px] font-semibold uppercase leading-snug tracking-wide text-slate-600">{label}</span>
    <b className="mt-auto break-words pt-1 font-[var(--font-display)] text-2xl font-semibold leading-tight tracking-tight text-[var(--navy)] tabular-nums sm:text-3xl">{value}</b>
  </article>;
}
