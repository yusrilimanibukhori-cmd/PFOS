'use client';

import { useEffect, useState } from 'react';
import type { BusinessRow } from '@/components/business-record-table';
import { applicationColumns, loadBusinessApplications } from '@/lib/business-records';
import { RecordStatusBadge } from '@/components/record-status-badge';

export function LiveApplicationBusinessSummary({ applicationId, status }: { applicationId: string; status: string }) {
  const [row, setRow] = useState<BusinessRow | null>(null);
  useEffect(() => {
    let active = true;
    loadBusinessApplications(applicationId).then(rows => { if (active) setRow(rows[0] ?? null); }).catch(() => { if (active) setRow(null); });
    return () => { active = false; };
  }, [applicationId, status]);
  return row ? <ApplicationBusinessSummary row={row}/> : <p className="mb-4 text-xs text-[var(--muted)]">Business summary is not available yet.</p>;
}

export function ApplicationBusinessSummary({ row }: { row: BusinessRow }) {
  return <dl className="mb-5 grid gap-4 rounded-2xl border border-[var(--line)] bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">{applicationColumns.map(column => {
    const value = row.values[column.key];
    const date = column.kind === 'date' && value ? Date.parse(value) : NaN;
    return <div key={column.key}><dt className="mb-2 text-xs text-[var(--muted)]">{column.label}</dt><dd className="text-sm font-medium leading-relaxed text-[var(--navy)]">{!value ? 'Not available' : column.kind === 'status' ? <RecordStatusBadge status={value}/> : Number.isFinite(date) ? <time dateTime={value}>{new Date(date).toLocaleString()}</time> : value}</dd></div>;
  })}</dl>;
}
