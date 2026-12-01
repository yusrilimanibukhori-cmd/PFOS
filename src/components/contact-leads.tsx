'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ClipboardList, Mail, Phone, Search, ShieldCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

type InternalRole = 'reviewer' | 'finance_manager' | 'administrator';
type ContactLead = { id: string; name: string; email: string; organization: string | null; phone: string | null; message: string; submitted_at: string };
const allowedRoles: InternalRole[] = ['reviewer', 'finance_manager', 'administrator'];

export function ContactLeadsPage() {
  const [role, setRole] = useState<InternalRole | null>(null);
  const [leads, setLeads] = useState<ContactLead[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) { if (active) setLoading(false); return; }
      const { data: access } = await supabase.from('internal_user_roles').select('role').eq('user_id', auth.user.id).maybeSingle();
      if (!access || !allowedRoles.includes(access.role as InternalRole)) { if (active) setLoading(false); return; }
      if (!active) return;
      setRole(access.role as InternalRole);
      const { data, error } = await supabase.from('contact_leads').select('id,name,email,organization,phone,message,submitted_at').order('submitted_at', { ascending: false }).limit(500);
      if (!active) return;
      if (error) setFailed(true);
      else setLeads((data ?? []) as ContactLead[]);
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) return leads;
    return leads.filter(lead => `${lead.name} ${lead.email} ${lead.organization ?? ''} ${lead.phone ?? ''} ${lead.message}`.toLowerCase().includes(value));
  }, [leads, query]);

  if (loading) return <div className="company-state">Loading contact leads…</div>;
  if (!role) return <main className="company-page"><div className="wrap company-page-wrap"><div className="review-access-denied"><ShieldCheck size={22}/><h1>Restricted workspace</h1><p>Contact leads are available only to assigned Internal Reviewers, Finance Managers, and Administrators.</p><Link className="button button-navy" href="/">Return to PFOS <ArrowRight size={15}/></Link></div></div></main>;

  return <main className="company-page"><div className="topline"><div className="wrap top-inner"><span>PFOS · INTERNAL REVIEW</span><Link href="/review">Review queue <ArrowRight size={13}/></Link></div></div><div className="wrap company-page-wrap review-page-wrap">
    <div className="review-nav"><Link href="/review">Review queue</Link><Link href="/review/pending">Pending reviews</Link><Link href="/review/meetings">Meetings</Link><Link href="/review/audit-logs">Audit logs</Link><Link className="selected" href="/review/leads">Contact leads</Link>{role === 'administrator' && <Link href="/review/users">User administration</Link>}</div>
    <div className="company-heading"><div className="company-title-icon"><ClipboardList size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> INTERNAL REVIEW WORKSPACE</div><h1>Contact leads</h1><p>Contact Us enquiries submitted through the PFOS website.</p></div></div>
    <div className="review-queue-tools"><span>{leads.length} {leads.length === 1 ? 'lead' : 'leads'}</span><label><Search size={14}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search contact leads"/></label></div>
    {failed ? <div className="projects-empty"><b>Unable to load contact leads</b><p>Please refresh the page and try again.</p></div> : filtered.length ? <div className="contact-lead-list">{filtered.map(lead => <article className="contact-lead-card" key={lead.id}><div className="contact-lead-top"><div><span className="dash-label">CONTACT ENQUIRY</span><h2>{lead.name}</h2></div><time dateTime={lead.submitted_at}>{new Date(lead.submitted_at).toLocaleString()}</time></div><div className="contact-lead-details"><span><Mail size={14}/><a href={`mailto:${encodeURIComponent(lead.email)}`}>{lead.email}</a></span>{lead.organization && <span>{lead.organization}</span>}{lead.phone && <span><Phone size={14}/><a href={`tel:${encodeURIComponent(lead.phone)}`}>{lead.phone}</a></span>}</div><p className="contact-lead-message">{lead.message}</p></article>)}</div> : <div className="projects-empty"><b>{leads.length ? 'No matching leads' : 'No contact leads yet'}</b><p>{leads.length ? 'Try a different search term.' : 'New Contact Us submissions will appear here.'}</p></div>}
  </div></main>;
}
