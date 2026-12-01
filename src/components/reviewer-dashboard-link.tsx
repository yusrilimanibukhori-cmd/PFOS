'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Handshake, ShieldCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export function ReviewerDashboardLink() {
  const [assigned, setAssigned] = useState(false);
  const [introducer, setIntroducer] = useState(false);
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const [{ data: access }, { data: profile }] = await Promise.all([
        supabase.from('internal_user_roles').select('role').eq('user_id', data.user.id).maybeSingle(),
        supabase.from('profiles').select('role').eq('id', data.user.id).maybeSingle(),
      ]);
      setAssigned(Boolean(access));
      setIntroducer(profile?.role === 'capital_introducer');
    });
  }, []);
  if (!assigned && !introducer) return null;
  return <>
    {introducer && <div className="company-dashboard-card internal-dashboard-card"><div className="company-card-icon"><Handshake size={18}/></div><div className="company-card-copy"><span className="dash-label">CAPITAL INTRODUCER WORKSPACE</span><b>Track your company referrals</b><small>Register company introductions and monitor linked projects and application progress.</small></div><Link className="company-card-link" href="/introducer">Open workspace <ArrowRight size={14}/></Link></div>}
    {assigned && <div className="company-dashboard-card internal-dashboard-card"><div className="company-card-icon"><ShieldCheck size={18}/></div><div className="company-card-copy"><span className="dash-label">INTERNAL REVIEW WORKSPACE</span><b>Application review tools</b><small>Review applications, manage workflow status, and add internal notes.</small></div><Link className="company-card-link" href="/review">Open queue <ArrowRight size={14}/></Link></div>}
  </>;
}
