'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Database, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { createDemoPreview, demoCounts, demoGroups, type DemoRecord } from '@/lib/demo-data';
import { InternalWorkspaceNav } from '@/components/internal-workspace-nav';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

function label(value: string) { return value.replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase()); }

export function DemoDataGenerator() {
  const [access, setAccess] = useState<'loading' | 'allowed' | 'denied'>('loading');
  const [preview, setPreview] = useState<DemoRecord[]>([]);
  const [saved, setSaved] = useState<DemoRecord[]>([]);
  const [batch, setBatch] = useState<{ id: string; created_at: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [failed, setFailed] = useState(false);

  async function loadSaved() {
    setLoading(true);
    const [batches, records] = await Promise.all([
      supabase.from('demo_data_batches').select('id,created_at').order('created_at', { ascending: false }),
      supabase.from('demo_data_records').select('entity_type,record_data'),
    ]);
    if (batches.error || records.error) {
      setFailed(true);
      setNotice('Unable to load demo data. Please retry before generating or deleting.');
    } else {
      setFailed(false);
      setBatch(batches.data?.[0] ?? null);
      setSaved((records.data ?? []) as DemoRecord[]);
    }
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    async function checkAccess() {
      const { data } = await supabase.auth.getUser();
      if (!data.user) { if (active) setAccess('denied'); return; }
      const { data: role } = await supabase.from('internal_user_roles').select('role').eq('user_id', data.user.id).maybeSingle();
      if (!active) return;
      if (role?.role !== 'administrator') { setAccess('denied'); return; }
      setAccess('allowed');
      setPreview(createDemoPreview());
      await loadSaved();
    }
    checkAccess();
    return () => { active = false; };
  }, []);

  async function generate() {
    setBusy(true); setNotice('');
    const { error } = await supabase.rpc('generate_pfos_demo_data', { p_records: preview });
    if (error) setNotice(`Generation failed: ${error.message}`);
    else setNotice('Generated all 100 DEMO DATA records exactly as previewed.');
    await loadSaved();
    setBusy(false);
  }

  async function remove() {
    setBusy(true); setNotice('');
    const { data, error } = await supabase.rpc('delete_pfos_demo_data');
    if (error) setNotice(`Deletion failed: ${error.message}`);
    else { setNotice(`Deleted ${data} demo records. Real PFOS data was not changed.`); setPreview(createDemoPreview()); }
    await loadSaved();
    setBusy(false);
  }

  if (access === 'loading') return <main className="company-state">Checking administrator access…</main>;
  if (access === 'denied') return <main className="company-state"><ShieldCheck size={28}/><h2>Administrator access required</h2><p>Only administrators can preview, generate, or delete demo data.</p><Link href="/#member" className="button button-navy">Back to workspace</Link></main>;
  const records = batch ? saved : preview;
  return <main className="company-page"><div className="wrap company-page-wrap review-page-wrap">
    <Link className="company-back" href="/#member"><ArrowLeft size={14}/> Workspace overview</Link>
    <InternalWorkspaceNav role="administrator"/>
    <div className="mb-6 flex items-start gap-4"><div className="rounded-2xl bg-amber-100 p-3 text-amber-800"><Database size={24}/></div><div><span className="dash-label">ADMINISTRATOR TOOLS</span><h1 className="my-2 text-3xl font-semibold tracking-tight text-[var(--navy)]">PFOS Demo Data Generator</h1><p className="text-sm leading-relaxed text-[var(--muted)]">Realistic Indonesian examples in a separate, clearly marked demo workspace.</p></div></div>
    <section className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-relaxed text-amber-950"><div className="mb-2 flex items-center gap-2 font-semibold"><ShieldCheck size={18}/> DEMO DATA — isolated from live workspaces</div><p>These samples are stored only in the demo tables. No live companies, projects, applications, accounts, files, or messages are created or modified. Introducer names are sample identities, not sign-in accounts. Document entries are sample metadata, not downloadable PDFs.</p></section>
    <div className="mb-6 flex flex-wrap gap-3">
      <Button className="h-11 rounded-xl bg-[var(--navy)] px-5 text-white hover:bg-[var(--navy-deep)]" disabled={busy || loading || failed || !!batch || preview.length !== 100} onClick={generate}><Database/> {busy ? 'Working…' : 'Generate Demo Data'}</Button>
      <Button variant="outline" className="h-11 rounded-xl border-[var(--line)] bg-white text-[var(--navy)] hover:bg-amber-50" disabled={busy || loading || !!batch} onClick={() => { setPreview(createDemoPreview()); setNotice('Preview refreshed. Generation will save these exact records.'); }}><RefreshCw/> Refresh Preview</Button>
      <AlertDialog><AlertDialogTrigger asChild><Button variant="outline" className="h-11 rounded-xl border-red-200 bg-white text-red-800 hover:bg-red-50" disabled={busy || loading || failed || !batch}><Trash2/> Delete Demo Data</Button></AlertDialogTrigger>
        <AlertDialogContent className="rounded-2xl border-[var(--line)] bg-[var(--paper)] text-[var(--ink)]"><AlertDialogHeader><AlertDialogTitle>Delete all demo data?</AlertDialogTitle><AlertDialogDescription className="text-[var(--muted)]">This permanently removes every batch and record from the isolated demo workspace. Real PFOS records are not touched.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel className="rounded-xl bg-white text-[var(--navy)]">Cancel</AlertDialogCancel><AlertDialogAction className="rounded-xl bg-red-800 text-white hover:bg-red-900" onClick={remove}>Delete Demo Data</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
      </AlertDialog>
      {failed && <Button variant="outline" className="rounded-xl bg-white text-[var(--navy)]" disabled={busy || loading} onClick={loadSaved}>Retry loading</Button>}
    </div>
    {notice && <p role="status" className="mb-5 rounded-xl border border-[var(--line)] bg-white p-4 text-sm text-[var(--ink)]">{notice}</p>}
    <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">{demoGroups.map((group, index) => <div className="rounded-xl border border-[var(--line)] bg-white p-4" key={group}><span className="text-xs text-[var(--muted)]">{label(group)}</span><div className="mt-1 text-2xl font-semibold text-[var(--navy)]">{demoCounts[index]}</div></div>)}</div>
    <div className="mb-5"><h2 className="text-xl font-semibold text-[var(--navy)]">{batch ? 'Generated Demo Data' : 'Preview — exact records to be created'}</h2><p className="mt-2 text-sm text-[var(--muted)]">{batch ? `Saved ${new Date(batch.created_at).toLocaleString()}. Delete this batch before generating another.` : 'Review all 100 records below. Random associations and timestamps are fixed in this preview until you refresh it.'}</p></div>
    {loading ? <p className="py-8 text-[var(--muted)]">Loading demo workspace…</p> : demoGroups.map(group => {
      const rows = records.filter(record => record.entity_type === group).sort((a, b) => a.record_data.record_key.localeCompare(b.record_data.record_key, undefined, { numeric: true }));
      const columns = Array.from(new Set(rows.flatMap(row => Object.keys(row.record_data))));
      return <section className="mb-6 overflow-hidden rounded-2xl border border-[var(--line)] bg-white" key={group}><div className="flex items-center justify-between gap-3 border-b border-[var(--line)] p-4"><h3 className="font-semibold text-[var(--navy)]">{label(group)} <span className="ml-2 text-xs font-normal text-[var(--muted)]">{rows.length} records</span></h3><span className="rounded-full bg-amber-100 px-3 py-1 text-[10px] font-semibold text-amber-900">DEMO DATA</span></div><Table className="text-xs"><TableHeader className="bg-[var(--paper)]"><TableRow>{columns.map(column => <TableHead className="whitespace-nowrap text-[var(--ink)]" key={column}>{label(column)}</TableHead>)}</TableRow></TableHeader><TableBody>{rows.map(row => <TableRow className="hover:bg-amber-50/50" key={row.record_data.record_key}>{columns.map(column => <TableCell className="min-w-28 max-w-xs align-top leading-relaxed text-[var(--ink)]" key={column}>{row.record_data[column] ?? '—'}</TableCell>)}</TableRow>)}</TableBody></Table></section>;
    })}
  </div></main>;
}
