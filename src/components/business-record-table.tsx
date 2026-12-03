'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUp, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RecordStatusBadge, recordStatusLabel } from '@/components/record-status-badge';

export type BusinessColumn = { key: string; label: string; kind?: 'status' | 'date' | 'money'; filter?: boolean };
export type BusinessRow = { key: string; values: Record<string, string | null | undefined>; href?: string; actions?: ReactNode };

export function BusinessRecordTable({ rows, columns, name, initialSort, emptyMessage = 'No records to display.' }: { rows: BusinessRow[]; columns: BusinessColumn[]; name: string; initialSort?: string; emptyMessage?: string }) {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [sort, setSort] = useState(initialSort ?? columns[0].key);
  const [descending, setDescending] = useState(!!initialSort && columns.find(column => column.key === initialSort)?.kind === 'date');
  const term = search.trim().toLowerCase();
  const filtered = rows.filter(row => columns.map(column => recordStatusLabel(row.values[column.key] ?? '')).join(' ').toLowerCase().includes(term) && columns.every(column => !filters[column.key] || row.values[column.key] === filters[column.key]));
  const sortColumn = columns.find(column => column.key === sort);
  const displayed = [...filtered].sort((a, b) => {
    const left = a.values[sort], right = b.values[sort];
    if (!left || !right) return left === right ? 0 : left ? -1 : 1;
    let result = 0;
    if (sortColumn?.kind === 'date') result = Date.parse(left) - Date.parse(right);
    else if (sortColumn?.kind === 'money') {
      const money = (value: string) => {
        const match = value.trim().match(/^([A-Za-z]{2,3}|\$)?\s*([\d,]+(?:\.\d+)?)\s*(thousand|million|billion|k|m|b)?$/i);
        if (!match) return null;
        const multipliers: Record<string, number> = { thousand: 1000, k: 1000, million: 1000000, m: 1000000, billion: 1000000000, b: 1000000000 };
        return { currency: (match[1] ?? '').toUpperCase(), amount: Number(match[2].replaceAll(',', '')) * (multipliers[match[3]?.toLowerCase()] ?? 1) };
      };
      const aMoney = money(left), bMoney = money(right);
      result = aMoney && bMoney ? aMoney.currency.localeCompare(bMoney.currency) || aMoney.amount - bMoney.amount : left.localeCompare(right, undefined, { numeric: true });
    } else result = recordStatusLabel(left).localeCompare(recordStatusLabel(right), undefined, { numeric: true });
    return (descending ? -result : result) || a.key.localeCompare(b.key);
  });
  const hasActions = rows.some(row => row.actions);
  const hasFilters = search || Object.values(filters).some(Boolean);
  function chooseSort(key: string) { if (sort === key) setDescending(!descending); else { setSort(key); setDescending(false); } }
  return <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
    <div className="space-y-3 border-b border-[var(--line)] bg-[var(--paper)] p-4">
      <div className="relative"><Search size={16} className="absolute left-3 top-3 text-[var(--muted)]"/><Input aria-label={`Search ${name}`} placeholder={`Search ${name}…`} value={search} onChange={event => setSearch(event.target.value)} className="h-10 rounded-xl border-[var(--line)] bg-white pl-9 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]"/></div>
      <div className="flex flex-wrap items-center gap-2">{columns.filter(column => column.filter).map(column => <Select key={column.key} value={filters[column.key] || '__all__'} onValueChange={value => setFilters(current => ({ ...current, [column.key]: value === '__all__' ? '' : value }))}><SelectTrigger aria-label={`Filter by ${column.label}`} className="h-9 w-44 rounded-xl border-[var(--line)] bg-white text-xs text-[var(--ink)]"><SelectValue/></SelectTrigger><SelectContent className="max-h-72 rounded-xl border-[var(--line)] bg-white text-[var(--ink)]"><SelectItem value="__all__">All · {column.label}</SelectItem>{[...new Set(rows.map(row => row.values[column.key]).filter((value): value is string => !!value))].sort().map(value => <SelectItem className="rounded-lg text-xs focus:bg-amber-50 focus:text-[var(--ink)]" key={value} value={value}>{column.kind === 'status' ? recordStatusLabel(value) : value}</SelectItem>)}</SelectContent></Select>)}
        <Select value={sort} onValueChange={setSort}><SelectTrigger aria-label={`Sort ${name} by`} className="h-9 w-44 rounded-xl border-[var(--line)] bg-white text-xs text-[var(--ink)]"><SelectValue/></SelectTrigger><SelectContent className="rounded-xl bg-white text-[var(--ink)]">{columns.map(column => <SelectItem className="text-xs focus:bg-amber-50 focus:text-[var(--ink)]" key={column.key} value={column.key}>Sort · {column.label}</SelectItem>)}</SelectContent></Select>
        <Button variant="outline" className="h-9 rounded-xl border-[var(--line)] bg-white text-xs text-[var(--ink)] hover:bg-amber-50" onClick={() => setDescending(!descending)}>{descending ? <ArrowDown/> : <ArrowUp/>}{descending ? 'Descending' : 'Ascending'}</Button>
        {hasFilters && <Button variant="ghost" className="h-9 rounded-xl text-xs text-[var(--navy)] hover:bg-amber-100" onClick={() => { setSearch(''); setFilters({}); }}>Clear filters</Button>}
      </div><p role="status" className="text-xs text-[var(--muted)]">Showing {displayed.length} of {rows.length} {name}</p>
    </div>
    <Table className="text-xs"><TableHeader className="bg-[var(--paper)]"><TableRow>{columns.map(column => <TableHead key={column.key} aria-sort={sort === column.key ? descending ? 'descending' : 'ascending' : 'none'}><button type="button" className="flex items-center gap-1 whitespace-nowrap py-2 text-xs font-semibold text-[var(--ink)]" onClick={() => chooseSort(column.key)}>{column.label}{sort === column.key && (descending ? <ArrowDown size={12}/> : <ArrowUp size={12}/>)}</button></TableHead>)}{hasActions && <TableHead className="text-[var(--ink)]">Actions</TableHead>}</TableRow></TableHeader><TableBody>{displayed.length ? displayed.map(row => <TableRow key={row.key} className="hover:bg-amber-50/50">{columns.map((column, index) => {
      const value = row.values[column.key];
      const date = column.kind === 'date' && value ? Date.parse(value) : NaN;
      const content = !value ? <span className="text-[var(--muted)]">Not available</span> : column.kind === 'status' ? <RecordStatusBadge status={value}/> : Number.isFinite(date) ? <time dateTime={value}>{new Date(date).toLocaleString()}</time> : value;
      return <TableCell key={column.key} className={`min-w-32 max-w-xs align-top leading-relaxed text-[var(--ink)] ${column.kind === 'money' ? 'whitespace-nowrap tabular-nums' : ''}`}>{index === 0 && row.href ? <Link href={row.href} className="font-semibold text-[var(--navy)] underline decoration-[var(--gold)] underline-offset-4">{content}</Link> : content}</TableCell>;
    })}{hasActions && <TableCell className="min-w-28 align-top">{row.actions}</TableCell>}</TableRow>) : <TableRow><TableCell colSpan={columns.length + (hasActions ? 1 : 0)} className="py-10 text-center text-[var(--muted)]">{rows.length ? 'No records match your search and filters.' : emptyMessage}</TableCell></TableRow>}</TableBody></Table>
  </div>;
}
