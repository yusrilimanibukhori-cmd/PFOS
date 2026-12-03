'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, RefreshCw, ShieldCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { InternalWorkspaceNav } from '@/components/internal-workspace-nav';

type AccessInfo = {
  email: string | null;
  profileRole: string | null;
  internalRole: string | null;
  profileError: boolean;
  internalError: boolean;
};

export function AdministratorDiagnostics() {
  const [info, setInfo] = useState<AccessInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(false);

  useEffect(() => {
    let active = true;
    let request = 0;
    async function load() {
      const currentRequest = ++request;
      setLoading(true);
      setInfo(null);
      setAuthError(false);
      try {
        const { data, error } = await supabase.auth.getUser();
        if (!active || currentRequest !== request) return;
        if (!data.user) {
          setAuthError(Boolean(error && error.name !== 'AuthSessionMissingError'));
          setLoading(false);
          return;
        }
        const [profile, internal] = await Promise.all([
          supabase.from('profiles').select('role').eq('id', data.user.id).maybeSingle(),
          supabase.from('internal_user_roles').select('role').eq('user_id', data.user.id).maybeSingle(),
        ]);
        if (!active || currentRequest !== request) return;
        setInfo({
          email: data.user.email ?? null,
          profileRole: profile.data?.role ?? null,
          internalRole: internal.data?.role ?? null,
          profileError: Boolean(profile.error),
          internalError: Boolean(internal.error),
        });
      } catch {
        if (active && currentRequest === request) setAuthError(true);
      } finally {
        if (active && currentRequest === request) setLoading(false);
      }
    }
    load();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const { data } = supabase.auth.onAuthStateChange(() => {
      clearTimeout(timer);
      timer = setTimeout(() => { void load(); }, 0);
    });
    return () => { active = false; clearTimeout(timer); data.subscription.unsubscribe(); };
  }, []);

  const isAdministrator = !info?.internalError && info?.internalRole === 'administrator';
  const internalRole = info?.internalRole;
  const validInternalRole = internalRole === 'reviewer' || internalRole === 'finance_manager' || internalRole === 'administrator' ? internalRole : null;

  return <main className="company-page"><div className="wrap company-page-wrap review-page-wrap">
    <Link className="company-back" href="/#member"><ArrowLeft size={14}/> Workspace overview</Link>
    {validInternalRole && <InternalWorkspaceNav role={validInternalRole}/>}
    <header className="mb-6 flex items-start gap-4"><div className="rounded-2xl bg-amber-100 p-3 text-amber-900"><ShieldCheck size={24}/></div><div><span className="dash-label">TEMPORARY · READ ONLY</span><h1 className="my-2 text-3xl font-semibold tracking-tight text-[var(--navy)]">Administrator access diagnostics</h1><p className="text-sm leading-relaxed text-[var(--muted)]">Current signed-in account information only. No role assignments or permissions are changed.</p></div></header>
    {loading ? <p role="status" className="py-8 text-[var(--muted)]">Reading current access information…</p> : !info ? <section className="rounded-2xl border border-[var(--line)] bg-white p-6"><h2 className="text-lg font-semibold text-[var(--navy)]">{authError ? 'Unable to verify the current user' : 'No signed-in user'}</h2><p className="mt-2 text-sm text-[var(--muted)]">{authError ? 'Authentication could not be verified. Retry to read current access information.' : 'Sign in to view your email, profile role, and internal role.'}</p></section> : <>
      <section className="overflow-hidden rounded-2xl border border-[var(--line)] bg-white"><dl className="divide-y divide-[var(--line)]">
        <div className="grid gap-2 p-5 sm:grid-cols-[220px_1fr]"><dt className="text-sm font-medium text-[var(--muted)]">Current logged-in user email</dt><dd className="break-all text-sm font-semibold text-[var(--navy)]">{info.email ?? 'No email on this account'}</dd></div>
        <div className="grid gap-2 p-5 sm:grid-cols-[220px_1fr]"><dt className="text-sm font-medium text-[var(--muted)]">Current profile role<small className="mt-1 block font-normal">profiles.role</small></dt><dd className="text-sm font-semibold text-[var(--navy)]">{info.profileError ? 'Unable to read profile role' : info.profileRole ?? 'No profile record found'}</dd></div>
        <div className="grid gap-2 p-5 sm:grid-cols-[220px_1fr]"><dt className="text-sm font-medium text-[var(--muted)]">Current internal role<small className="mt-1 block font-normal">internal_user_roles.role</small></dt><dd className="text-sm font-semibold text-[var(--navy)]">{info.internalError ? 'Unable to read internal role' : info.internalRole ?? 'No internal role assigned'}</dd></div>
      </dl></section>
      <section className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-relaxed text-amber-950"><h2 className="mb-2 font-semibold">{info.internalError ? 'Administrator status could not be verified' : isAdministrator ? 'Administrator recognized' : 'Not identified as an administrator'}</h2><p>Administrator identification requires <code className="font-semibold">internal_user_roles.role = administrator</code> for the current user. The profile role is not used to grant administrator access. This page does not grant access to any protected feature.</p></section>
    </>}
    <Button className="mt-6 rounded-xl border-[var(--line)] bg-white text-[var(--navy)] hover:bg-amber-50" variant="outline" disabled={loading} onClick={() => window.location.reload()}><RefreshCw size={16}/> Refresh access information</Button>
  </div></main>;
}
