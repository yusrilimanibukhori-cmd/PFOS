'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { isInternalRole, type InternalRole } from '@/lib/internal-roles';

export function WorkspaceFrame({ children }: { children: ReactNode }) {
  return <main className="company-page"><div className="topline"><div className="wrap top-inner"><span>PFOS · INTERNAL REVIEW</span><Link href="/#member">Member workspace <ArrowRight size={13}/></Link></div></div><div className="wrap company-page-wrap review-page-wrap">{children}</div></main>;
}

export function InternalWorkspaceGate({ render, superAdminOnly = false }: { render: (role: InternalRole) => ReactNode; superAdminOnly?: boolean }) {
  const [role, setRole] = useState<InternalRole | null | undefined>(undefined);
  useEffect(() => {
    let active = true;
    async function checkAccess() {
      const { data: { user } } = await supabase.auth.getUser();
      const { data } = user ? await supabase.from('internal_user_roles').select('role').eq('user_id', user.id).maybeSingle() : { data: null };
      if (active) setRole(isInternalRole(data?.role) ? data.role : null);
    }
    void checkAccess();
    const { data } = supabase.auth.onAuthStateChange(event => {
      if (event === 'SIGNED_OUT') { active = false; setRole(null); }
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);
  if (role === undefined) return <WorkspaceFrame><div className="company-state">Checking workspace access…</div></WorkspaceFrame>;
  if (!role || (superAdminOnly && role !== 'super_admin')) return <WorkspaceFrame><div className="review-access-denied"><ShieldCheck size={22}/><h1>Restricted workspace</h1><p>{superAdminOnly ? 'Super Admin access is required.' : 'This workspace is available only to Managers and Super Admins.'}</p><Link className="button button-navy" href={role ? '/review' : '/#member'}>{role ? 'Back to dashboard' : 'Return to PFOS'} <ArrowRight size={15}/></Link></div></WorkspaceFrame>;
  return <>{render(role)}</>;
}
