'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ClipboardList } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export function FundingApplicationsDashboard() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { count: applicationCount } = await supabase.from('funding_applications').select('id', { count: 'exact', head: true }).eq('user_id', data.user.id);
      setCount(applicationCount ?? 0);
    });
  }, []);
  return <div className="company-dashboard-card">
    <div className="company-card-icon"><ClipboardList size={18}/></div>
    <div className="company-card-copy"><span className="dash-label">TOTAL APPLICATIONS</span><b>{count ? `${count} ${count === 1 ? 'application' : 'applications'}` : 'Review your applications'}</b><small>View your application references and current status.</small></div>
    <Link className="company-card-link" href="/applications">View applications <ArrowRight size={14}/></Link>
  </div>;
}
