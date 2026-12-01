'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ShieldCheck, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

type InternalRole = 'reviewer' | 'finance_manager' | 'administrator';
type UserAccount = { user_id: string; email: string; full_name: string | null; role: InternalRole | null; granted_at: string | null; account_created_at: string };
const roles: { value: InternalRole; label: string }[] = [
  { value: 'reviewer', label: 'Reviewer' },
  { value: 'finance_manager', label: 'Finance Manager' },
  { value: 'administrator', label: 'Administrator' },
];

export function InternalUserAdministration() {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [pendingRoles, setPendingRoles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  async function loadUsers() {
    const { data, error } = await supabase.rpc('admin_list_internal_users');
    if (error) setNotice('Unable to load internal users. Please confirm your administrator access.');
    else setUsers((data ?? []) as UserAccount[]);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) { if (active) { setAuthorized(false); setLoading(false); } return; }
      const { data: access } = await supabase.from('internal_user_roles').select('role').eq('user_id', data.user.id).maybeSingle();
      if (!active) return;
      const isAdmin = access?.role === 'administrator';
      setAuthorized(isAdmin);
      if (isAdmin) await loadUsers();
      else setLoading(false);
    });
    return () => { active = false; };
  }, []);

  async function assignRole(user: UserAccount) {
    const role = pendingRoles[user.user_id];
    if (!role || role === user.role) return;
    setSavingId(user.user_id); setNotice('');
    const { error } = await supabase.rpc('admin_set_internal_user_role', { p_user_id: user.user_id, p_role: role });
    if (error) setNotice(error.message.includes('last administrator') ? 'The only administrator cannot be demoted.' : 'Unable to save this role assignment.');
    else {
      setUsers(current => current.map(row => row.user_id === user.user_id ? { ...row, role: role as InternalRole, granted_at: new Date().toISOString() } : row));
      setPendingRoles(current => ({ ...current, [user.user_id]: '' }));
      setNotice(`Role updated for ${user.email}.`);
    }
    setSavingId(null);
  }

  if (authorized === null || loading) return <main className="company-state">Loading internal user administration…</main>;
  if (!authorized) return <main className="company-page"><div className="topline"><div className="wrap top-inner"><span>PFOS · INTERNAL REVIEW</span><Link href="/review">Review queue <ArrowRight size={13}/></Link></div></div><div className="wrap company-page-wrap review-page-wrap"><div className="review-access-denied"><ShieldCheck size={22}/><h1>Administrator access required</h1><p>Only assigned administrators can view internal accounts or change role assignments.</p><Link className="button button-navy" href="/review">Back to review workspace <ArrowRight size={15}/></Link></div></div></main>;

  return <main className="company-page"><div className="topline"><div className="wrap top-inner"><span>PFOS · INTERNAL REVIEW</span><Link href="/#member">Member workspace <ArrowRight size={13}/></Link></div></div><div className="wrap company-page-wrap review-page-wrap">
    <div className="review-nav"><Link href="/review">Review queue</Link><Link href="/review/pending">Pending reviews</Link><Link href="/review/meetings">Meetings</Link><Link href="/review/audit-logs">Audit logs</Link><Link className="selected" href="/review/users">User administration</Link></div>
    <div className="company-heading"><div className="company-title-icon"><Users size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> ADMINISTRATION</div><h1>Internal users</h1><p>Assign a single internal role to registered PFOS user accounts.</p></div></div>
    <div className="internal-user-policy"><ShieldCheck size={15}/><span>Only administrators can manage roles. Changes take effect immediately and are checked again by the database.</span></div>
    {notice && <p className="notice-text internal-user-notice" role="status">{notice}</p>}
    <div className="internal-user-list-head"><span>ACCOUNT</span><span>ASSIGNED ROLE</span><span>CHANGE ROLE</span></div>
    {loading ? <div className="projects-empty">Loading accounts…</div> : users.length ? <div className="internal-user-list">{users.map(user => {
      const selectedRole = pendingRoles[user.user_id] ?? user.role ?? '';
      return <article className="internal-user-row" key={user.user_id}><div className="internal-user-account"><b>{user.full_name || user.email}</b><small>{user.full_name ? user.email : 'Registered PFOS account'}</small><small>Account created {new Date(user.account_created_at).toLocaleDateString()}</small></div><div><span className={`internal-role-pill${user.role === 'administrator' ? ' admin' : ''}`}>{roles.find(role => role.value === user.role)?.label ?? 'Not assigned'}</span></div><div className="internal-user-actions"><select aria-label={`Role for ${user.email}`} value={selectedRole} onChange={event => setPendingRoles(current => ({ ...current, [user.user_id]: event.target.value }))}><option value="" disabled>Select a role</option>{roles.map(role => <option value={role.value} key={role.value}>{role.label}</option>)}</select><button className="button button-navy" onClick={() => assignRole(user)} disabled={!selectedRole || selectedRole === user.role || savingId === user.user_id}>{savingId === user.user_id ? 'Saving…' : 'Save role'}</button></div></article>;
    })}</div> : <div className="projects-empty"><b>No user accounts found</b><p>Registered PFOS accounts will appear here.</p></div>}
    <p className="company-disclaimer">Role changes grant access to internal review tools. Account credentials and applicant-owned records are not changed by this page.</p>
  </div></main>;
}
