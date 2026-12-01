'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export function ReviewerDashboardLink() {
  const [assigned, setAssigned] = useState(false);
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: access } = await supabase.from('internal_user_roles').select('role').eq('user_id', data.user.id).maybeSingle();
      setAssigned(Boolean(access));
    });
  }, []);
  if (!assigned) return null;
  return <div className="company-dashboard-card internal-dashboard-card"><div className="company-card-icon"><ShieldCheck size={18}/></div><div className="company-card-copy"><span className="dash-label">INTERNAL REVIEW WORKSPACE</span><b>Application review tools</b><small>Review applications, manage workflow status, and add internal notes.</small></div><Link className="company-card-link" href="/review">Open queue <ArrowRight size={14}/></Link></div>;
}
