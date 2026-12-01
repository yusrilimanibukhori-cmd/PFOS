'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ClipboardList, Search } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

type AuditEntry = { id: string; application_id: string | null; actor_label: string; entity_type: string; action: string; summary: string; created_at: string };
type StaffRole = 'reviewer' | 'finance_manager' | 'administrator';

export function AuditLogsPage() {
  const [role, setRole] = useState<StaffRole | null>(null);
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [entity, setEntity] = useState('all');
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) { setLoading(false); return; }
      const { data: access } = await supabase.from('internal_user_roles').select('role').eq('user_id', data.user.id).maybeSingle();
      if (!access || !['reviewer','finance_manager','administrator'].includes(access.role)) { setLoading(false); return; }
      setRole(access.role as StaffRole);
      const { data: rows } = await supabase.from('application_audit_logs').select('id,application_id,actor_label,entity_type,action,summary,created_at').order('created_at', { ascending: false }).limit(300);
      setEntries(rows ?? []); setLoading(false);
    });
  }, []);
  if (loading) return <div className="company-state">Loading audit logs…</div>;
  if (!role) return <main className="company-page"><div className="wrap company-page-wrap"><div className="review-access-denied"><h1>Restricted workspace</h1><p>Audit logs are available only to assigned reviewers, finance managers, and administrators.</p><Link className="button button-navy" href="/">Return to PFOS <ArrowRight size={15}/></Link></div></div></main>;
  const filtered = entries.filter(item => (entity === 'all' || item.entity_type === entity) && `${item.summary} ${item.actor_label} ${item.action}`.toLowerCase().includes(query.toLowerCase()));
  return <main className="company-page"><div className="topline"><div className="wrap top-inner"><span>PFOS · INTERNAL REVIEW</span><Link href="/review">Review queue <ArrowRight size={13}/></Link></div></div><div className="wrap company-page-wrap review-page-wrap"><div className="review-nav"><Link href="/review">Review queue</Link><Link href="/review/pending">Pending reviews</Link><Link href="/review/meetings">Meetings</Link><Link className="selected" href="/review/audit-logs">Audit logs</Link></div><div className="company-heading"><div className="company-title-icon"><ClipboardList size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> INTERNAL REVIEW WORKSPACE</div><h1>Audit logs</h1><p>Internal record of application, meeting, document, and review-note activity.</p></div></div><div className="audit-tools"><label><Search size={14}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search audit records"/></label><select value={entity} onChange={event => setEntity(event.target.value)}><option value="all">All activity</option><option value="application">Applications</option><option value="meeting">Meetings</option><option value="document">Documents</option><option value="internal_note">Internal notes</option></select></div>{filtered.length ? <div className="audit-list">{filtered.map(entry => <article className="audit-row" key={entry.id}><span className={`audit-entity entity-${entry.entity_type}`}>{entry.entity_type.replace('_', ' ')}</span><div><b>{entry.summary}</b><small>{entry.actor_label} · {entry.action.replace('_', ' ')}</small></div><time dateTime={entry.created_at}>{new Date(entry.created_at).toLocaleString()}</time>{entry.application_id && <Link href={`/review/applications/${entry.application_id}`} aria-label="Open application"><ArrowRight size={15}/></Link>}</article>)}</div> : <div className="projects-empty"><b>No audit activity found</b><p>Relevant internal actions will be recorded here as they occur.</p></div>}</div></main>;
}
