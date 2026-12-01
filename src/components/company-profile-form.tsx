'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Building2, ShieldCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

type CompanyProfile = {
  company_name: string; country: string; industry: string; website: string; company_description: string;
  legal_entity_type: string; contact_person: string; position: string; email: string; phone_number: string;
};
const fields: { name: keyof CompanyProfile; label: string; placeholder: string; required?: boolean; type?: string; wide?: boolean }[] = [
  { name: 'company_name', label: 'Company Name', placeholder: 'Registered or operating name', required: true },
  { name: 'country', label: 'Country', placeholder: 'Country of registration or operation', required: true },
  { name: 'industry', label: 'Industry', placeholder: 'e.g. Renewable energy, infrastructure', required: true },
  { name: 'website', label: 'Website', placeholder: 'https://example.com', type: 'url' },
  { name: 'legal_entity_type', label: 'Legal Entity Type', placeholder: 'e.g. Limited liability company', required: true },
  { name: 'contact_person', label: 'Contact Person', placeholder: 'Full name', required: true },
  { name: 'position', label: 'Position', placeholder: 'Role or title', required: true },
  { name: 'email', label: 'Email', placeholder: 'name@company.com', required: true, type: 'email' },
  { name: 'phone_number', label: 'Phone Number', placeholder: 'Include country code', required: true, type: 'tel' },
  { name: 'company_description', label: 'Company Description', placeholder: 'Briefly describe the organisation and its activities', required: true, wide: true },
];
const emptyProfile: CompanyProfile = { company_name: '', country: '', industry: '', website: '', company_description: '', legal_entity_type: '', contact_person: '', position: '', email: '', phone_number: '' };

export function CompanyProfileForm() {
  const [userId, setUserId] = useState<string | null>(null);
  const [values, setValues] = useState<CompanyProfile>(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) { setLoading(false); return; }
      setUserId(data.user.id);
      const { data: company } = await supabase.from('company_profiles').select('company_name,country,industry,website,company_description,legal_entity_type,contact_person,position,email,phone_number').eq('user_id', data.user.id).maybeSingle();
      if (company) setValues(company);
      setLoading(false);
    });
  }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId) return;
    setBusy(true); setNotice('');
    const { error } = await supabase.from('company_profiles').upsert({ ...values, user_id: userId, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    setNotice(error ? error.message : 'Company profile saved.');
    setBusy(false);
  }

  if (loading) return <div className="company-state">Loading your company profile…</div>;
  if (!userId) return <div className="company-state"><h2>Sign in to continue</h2><p>Company profiles are available to registered PFOS members.</p><Link className="button button-navy" href="/#member">Go to member access <ArrowRight size={15}/></Link></div>;

  return (
    <main className="company-page">
      <div className="topline"><div className="wrap top-inner"><span>Independent project finance facilitation · Indonesia</span><Link href="/#member">Member workspace <ArrowRight size={13}/></Link></div></div>
      <div className="wrap company-page-wrap">
        <Link className="company-back" href="/#member"><ArrowLeft size={14}/> Back to dashboard</Link>
        <div className="company-heading"><div className="company-title-icon"><Building2 size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> COMPANY PROFILE</div><h1>Organisation details</h1><p>Provide basic information about your company and primary contact. You can update these details later.</p></div></div>
        <form className="company-form" onSubmit={saveProfile}>
          <div className="company-form-grid">
            {fields.map(field => <label className={field.wide ? 'company-field wide' : 'company-field'} key={field.name}>{field.label}<input type={field.type ?? 'text'} required={field.required} value={values[field.name]} onChange={event => setValues({ ...values, [field.name]: event.target.value })} placeholder={field.placeholder}/></label>)}
          </div>
          <div className="company-form-foot"><span><ShieldCheck size={15}/> Your profile is visible only to you in your PFOS account.</span><button className="button button-navy" disabled={busy}>{busy ? 'Saving…' : 'Save company profile'} <ArrowRight size={15}/></button></div>
          {notice && <small className="notice-text">{notice}</small>}
        </form>
        <p className="company-disclaimer">Company profile information supports project facilitation and is not a financing application. Please do not submit confidential information at this stage.</p>
      </div>
    </main>
  );
}
