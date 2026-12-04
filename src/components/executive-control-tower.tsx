'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Building2, CalendarDays, ClipboardList, FileText, Handshake, Layers3, LoaderCircle, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { InternalWorkspaceNav } from '@/components/internal-workspace-nav';
import { ExecutiveTowerCharts } from '@/components/executive-tower-charts';
import { ExecutiveTowerActivity } from '@/components/executive-tower-activity';
import type { ExecutiveAnalytics } from '@/lib/executive-control-tower';

const metrics = [
  { key: 'companies', label: 'Companies', icon: Building2, description: 'Registered entities' },
  { key: 'projects', label: 'Projects', icon: Layers3, description: 'Project portfolio' },
  { key: 'applications', label: 'Applications', icon: ClipboardList, description: 'Funding applications' },
  { key: 'documents', label: 'Documents', icon: FileText, description: 'Uploaded records' },
  { key: 'introducers', label: 'Capital introducers', icon: Handshake, description: 'Referral network' },
  { key: 'meetings', label: 'Meetings', icon: CalendarDays, description: 'All scheduled records' },
  { key: 'leads', label: 'Leads', icon: Users, description: 'Inbound enquiries' },
] as const;

function PortfolioIllustration() {
  return <svg aria-hidden="true" viewBox="0 0 360 190" className="pointer-events-none absolute bottom-0 right-5 hidden h-44 w-80 text-[var(--gold-light)] opacity-25 lg:block" fill="none"><path d="M0 162h360M20 20v160M90 20v160M160 20v160M230 20v160M300 20v160M0 55h360M0 105h360" stroke="currentColor" strokeOpacity=".25"/><path d="M25 162V96l35-18v84m0-59 30-15v74m25 0V55l40-18v125m0-90 35-18v108m35 0V89l35-16v89m0-46 30-15v61" stroke="currentColor" strokeWidth="1.5"/><path d="M13 130 76 114l64-33 66 9 71-45 50-22" stroke="currentColor" strokeWidth="2"/><circle cx="76" cy="114" r="4" fill="currentColor"/><circle cx="140" cy="81" r="4" fill="currentColor"/><circle cx="206" cy="90" r="4" fill="currentColor"/><circle cx="277" cy="45" r="4" fill="currentColor"/><path d="m317 24 12-3-3 12" stroke="currentColor" strokeWidth="2"/></svg>;
}

export function ExecutiveControlTower() {
  const [data, setData] = useState<ExecutiveAnalytics | null>(null);
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const generation = useRef(0);

  const load = useCallback(async () => {
    const request = ++generation.current;
    setBusy(true);
    setError(null);
    try {
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (request !== generation.current) return;
      if (!auth.user && !authError) { setAuthorized(false); setData(null); return; }
      if (authError) {
        if (authError.name === 'AuthSessionMissingError') { setAuthorized(false); setData(null); return; }
        throw authError;
      }
      const { data: role, error: roleError } = await supabase.from('internal_user_roles').select('role').eq('user_id', auth.user!.id).maybeSingle();
      if (request !== generation.current) return;
      if (roleError) throw roleError;
      if (role?.role !== 'super_admin') { setAuthorized(false); setData(null); return; }
      setAuthorized(true);
      const { data: result, error: analyticsError } = await supabase.functions.invoke<ExecutiveAnalytics>('executive-control-tower', { body: {} });
      if (request !== generation.current) return;
      if (analyticsError) {
        if (analyticsError.context instanceof Response && [401, 403].includes(analyticsError.context.status)) { setAuthorized(false); setData(null); return; }
        throw analyticsError;
      }
      if (!result) throw new Error('Empty analytics response');
      setData(result);
    } catch {
      if (request === generation.current) setError('Unable to load the Control Tower. Retry to fetch the latest portfolio analytics.');
    } finally {
      if (request === generation.current) setBusy(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const { data: listener } = supabase.auth.onAuthStateChange(event => {
      if (event === 'SIGNED_OUT') { generation.current++; setData(null); setAuthorized(false); setBusy(false); setError(null); }
    });
    return () => { generation.current++; listener.subscription.unsubscribe(); };
  }, [load]);

  return <main className="min-h-screen bg-[var(--paper)] [--tower-teal:#0f766e] [--tower-blue:#356084] [--tower-gold:#9a702f] [--tower-violet:#77618b] [--tower-slate:#617487] [--tower-red:#ad5144]">
    <header className="border-b border-[var(--line)] bg-white"><div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 py-4 md:px-10"><Link href="/" aria-label="PFOS home" className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--navy)] text-[var(--gold-light)]"><Building2 size={21}/></span><div><b className="font-[var(--font-display)] text-lg tracking-wider text-[var(--navy)]">PFOS</b><span className="mt-0.5 block text-[8px] uppercase tracking-[0.16em] text-[var(--muted)]">Project Finance Operating System</span></div></Link><Link href="/#member" className="flex items-center gap-2 text-[11px] text-[var(--muted)] hover:text-[var(--tower-teal)]">Member workspace <ArrowUpRight size={14}/></Link></div></header>
    <div className="mx-auto max-w-[1440px] px-5 py-6 md:px-10 md:py-8">
      {authorized && <InternalWorkspaceNav role="super_admin"/>}
      <section className="relative overflow-hidden rounded-[28px] bg-[var(--navy)] px-6 py-8 text-white md:px-9 md:py-10"><PortfolioIllustration/><div className="relative z-10"><div className="mb-4 flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--gold-light)]"><span className="h-px w-6 bg-[var(--gold)]"/> Super Admin · portfolio intelligence</div><div className="flex flex-col justify-between gap-6 md:flex-row md:items-end"><div><h1 className="font-[var(--font-display)] text-3xl font-semibold tracking-[-0.045em] sm:text-4xl md:text-[42px]">Executive <span className="text-[var(--gold-light)]">Control Tower</span></h1><p className="mt-3 max-w-xl text-xs leading-relaxed text-slate-300 md:text-sm">One clear perspective on your project finance ecosystem.<br className="hidden sm:block"/> Portfolio performance, capital relationships, and operational momentum.</p></div>{authorized && <Button disabled={busy} onClick={() => void load()} variant="outline" className="h-10 w-fit shrink-0 rounded-xl border-white/25 bg-white/10 px-4 text-xs text-white shadow-none hover:bg-white/20 hover:text-white focus-visible:ring-[var(--gold-light)]"><RefreshCw className={busy ? 'animate-spin motion-reduce:animate-none' : ''}/>{busy ? 'Refreshing…' : 'Refresh insights'}</Button>}</div></div></section>
      {authorized === false ? <section className="mx-auto my-12 flex max-w-lg flex-col items-center rounded-[24px] border border-[var(--line)] bg-white p-10 text-center"><ShieldCheck size={32} className="text-[var(--tower-teal)]"/><h2 className="mt-5 text-2xl font-semibold text-[var(--navy)]">Super Admin access required</h2><p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">The Control Tower is restricted to users assigned the Super Admin role in the internal workspace.</p><Button asChild className="mt-6 rounded-xl bg-[var(--tower-teal)] text-white hover:bg-teal-800"><Link href="/">Return to PFOS <ArrowUpRight/></Link></Button></section> : <>
        <div className="my-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-center"><div className="flex items-center gap-2 text-[11px] text-[var(--muted)]"><ShieldCheck size={14} className="text-[var(--tower-teal)]"/> Organization-wide overview <span className="mx-1 text-slate-300">/</span> Live records only</div><div className="flex items-center gap-2 text-[10px] text-[var(--muted)]">{busy ? <><LoaderCircle size={12} className="animate-spin motion-reduce:animate-none"/>{authorized === null ? 'Verifying Super Admin access' : 'Loading portfolio intelligence'}</> : data ? <><span className={`h-1.5 w-1.5 rounded-full ${error ? 'bg-amber-600' : 'bg-[var(--tower-teal)]'}`}/>{error ? 'Previous snapshot · ' : 'Updated '}{new Date(data.updatedAt).toLocaleString()}</> : 'No snapshot loaded'}</div></div>
        {error && <div role="alert" className="mb-5 flex flex-col items-start justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center"><p className="text-xs leading-relaxed text-amber-900">{error}{data && ' The previous snapshot remains visible below.'}</p><Button onClick={() => void load()} disabled={busy} className="h-8 rounded-lg bg-amber-800 px-3 text-xs text-white hover:bg-amber-900">Retry</Button></div>}
        {data ? <><section aria-label="Portfolio key performance indicators" className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">{metrics.map((metric, index) => <article key={metric.key} className="min-w-0 rounded-[20px] border border-[var(--line)] bg-white px-4 py-5 transition-shadow hover:shadow-md"><div className="mb-4 flex items-center justify-between"><span className={`flex h-9 w-9 items-center justify-center rounded-xl ${index === 4 ? 'bg-amber-50 text-[var(--tower-gold)]' : index % 2 === 0 ? 'bg-teal-50 text-[var(--tower-teal)]' : 'bg-slate-100 text-[var(--tower-blue)]'}`}><metric.icon size={17}/></span><span className="text-[8px] tracking-widest text-[var(--muted)]">{String(index + 1).padStart(2, '0')}</span></div><h2 className="min-h-8 text-[11px] font-medium leading-4 text-[var(--muted)]">{metric.label}</h2><p className="mt-1 font-[var(--font-display)] text-3xl font-semibold tracking-tight text-[var(--navy)] tabular-nums">{data.counts[metric.key].toLocaleString()}</p><p className="mt-3 text-[9px] leading-relaxed text-[var(--muted)]">{metric.description}</p></article>)}</section><ExecutiveTowerCharts data={data}/><ExecutiveTowerActivity data={data}/></> : busy ? <div role="status" aria-label="Loading executive analytics" aria-busy="true"><div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">{metrics.map(metric => <div key={metric.key} className="h-44 animate-pulse rounded-[20px] border border-[var(--line)] bg-white p-4 motion-reduce:animate-none"><div className="h-9 w-9 rounded-xl bg-slate-100"/><div className="mt-5 h-3 w-20 rounded bg-slate-100"/><div className="mt-4 h-7 w-12 rounded bg-slate-100"/></div>)}</div><div className="mt-5 grid gap-5 lg:grid-cols-3">{[1, 2, 3].map(index => <div key={index} className="h-80 animate-pulse rounded-[24px] border border-[var(--line)] bg-white motion-reduce:animate-none"/>)}</div></div> : null}
      </>}
      <footer className="mt-8 flex flex-col justify-between gap-3 border-t border-[var(--line)] pt-5 text-[10px] leading-relaxed text-[var(--muted)] sm:flex-row"><span>PFOS · Executive intelligence<br/>Read-only reporting. Isolated demo data is not included.</span><Link href="/review/applications" className="flex items-center gap-2 self-start hover:text-[var(--tower-teal)]"><ArrowLeft size={12}/>Back to review queue</Link></footer>
    </div>
  </main>;
}
