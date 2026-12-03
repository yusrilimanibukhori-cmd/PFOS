import type { DemoGroup, DemoRecord } from '@/lib/demo-data';
import { DemoApplicationsTable, DemoStatusBadge } from '@/components/demo-applications-table';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const label = (value: string) => value.replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase());

export function DemoRecordsTable({ records, group }: { records: DemoRecord[]; group: DemoGroup }) {
  if (group === 'applications') return <DemoApplicationsTable records={records}/>;
  const lookup = new Map(records.map(row => [row.record_data.record_key, row.record_data]));
  const relationships: Record<string, { column: string; field: string }> = {
    application_key: { column: 'application_number', field: 'application_number' },
    company_key: { column: 'company_name', field: 'company_name' },
    project_key: { column: 'project_name', field: 'project_name' },
    introducer_key: { column: 'capital_introducer_name', field: 'name' },
  };
  const rows = records.filter(record => record.entity_type === group).sort((a, b) => a.record_data.record_key.localeCompare(b.record_data.record_key, undefined, { numeric: true })).map(record => {
    const display: Record<string, string> = {};
    for (const [column, value] of Object.entries(record.record_data)) {
      if (column === 'record_key') continue;
      const relationship = relationships[column];
      if (relationship) display[relationship.column] = lookup.get(value)?.[relationship.field] ?? 'Not available';
      else display[column] = value;
    }
    return { key: record.record_data.record_key, display };
  });
  const columns = Array.from(new Set(rows.flatMap(row => Object.keys(row.display))));
  return <section className="mb-6 overflow-hidden rounded-2xl border border-[var(--line)] bg-white"><div className="flex items-center justify-between gap-3 border-b border-[var(--line)] p-4"><h3 className="font-semibold text-[var(--navy)]">{label(group)} <span className="ml-2 text-xs font-normal text-[var(--muted)]">{rows.length} records</span></h3><span className="rounded-full bg-amber-100 px-3 py-1 text-[10px] font-semibold text-amber-900">DEMO DATA</span></div><Table className="text-xs"><TableHeader className="bg-[var(--paper)]"><TableRow>{columns.map(column => <TableHead className="whitespace-nowrap text-[var(--ink)]" key={column}>{label(column)}</TableHead>)}</TableRow></TableHeader><TableBody>{rows.map(row => <TableRow className="hover:bg-amber-50/50" key={row.key}>{columns.map(column => {
    const value = row.display[column];
    const date = column.endsWith('_at') && value ? Date.parse(value) : NaN;
    return <TableCell className="min-w-28 max-w-xs align-top leading-relaxed text-[var(--ink)]" key={column}>{column === 'status' && value ? <DemoStatusBadge status={value}/> : Number.isFinite(date) ? <time dateTime={value}>{new Date(date).toLocaleString()}</time> : value ?? '—'}</TableCell>;
  })}</TableRow>)}</TableBody></Table></section>;
}
