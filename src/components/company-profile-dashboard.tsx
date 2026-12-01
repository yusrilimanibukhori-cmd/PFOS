'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Building2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

type Company = { company_name: string };

export function CompanyProfileDashboard() {
  const [company, setCompany] = useState<Company | null>(null);
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: companyProfile } = await supabase.from('company_profiles').select('company_name').eq('user_id', data.user.id).maybeSingle();
      if (companyProfile) setCompany(companyProfile);
    });
  }, []);

  return (
    <div className="company-dashboard-card">
      <div className="company-card-icon"><Building2 size={18}/></div>
      <div className="company-card-copy"><span className="dash-label">COMPANY PROFILE</span><b>{company?.company_name ?? 'Add your organisation details'}</b><small>{company ? 'Your company information is saved.' : 'Create a profile to provide basic company and contact details.'}</small></div>
      <Link className="company-card-link" href="/company-profile">{company ? 'View / edit' : 'Create profile'} <ArrowRight size={14}/></Link>
    </div>
  );
}
