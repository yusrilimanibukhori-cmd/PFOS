'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { InternalWorkspaceNav } from '@/components/internal-workspace-nav';
import { useAccountActivation } from '@/components/account-activation-gate';
import { ArrowRight, ShieldCheck, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

import { internalRoleLabels, type InternalRole } from '@/lib/internal-roles';
type UserAccount = { user_id: string; email: string; full_name: string | null; role: InternalRole | null; granted_at: string | null; account_created_at: string; is_active: boolean };
const roles: { value: InternalRole; label: string }[] = [
  { value: 'manager', label: internalRoleLabels.manager },
  { value: 'super_admin', label: internalRoleLabels.super_admin },
];

export function InternalUserAdministration({ manageRoles = false }: { manageRoles?: boolean }) {
  const { refresh } = useAccountActivation();
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [pendingRoles, setPendingRoles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  async function loadUsers() {
    const { data, error } = await supabase.rpc('admin_list_accounts_with_activation');
    if (error) setNotice('Unable to load internal users. Please confirm your Super Admin access.');
    else setUsers((data ?? []) as UserAccount[]);
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) { if (active) { setAuthorized(false); setLoading(false); } return; }
      const { data: access } = await supabase.from('internal_user_roles').select('role').eq('user_id', data.user.id).maybeSingle();
      if (!active) return;
      const isAdmin = access?.role === 'super_admin';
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
    if (error) setNotice(error.message.includes('last super admin') ? 'The only Super Admin cannot be demoted.' : 'Unable to save this role assignment.');
    else {
      setUsers(current => current.map(row => row.user_id === user.user_id ? { ...row, role: role as InternalRole, granted_at: new Date().toISOString() } : row));
      setPendingRoles(current => ({ ...current, [user.user_id]: '' }));
      setNotice(`Role updated for ${user.email}.`);
    }
    setSavingId(null);
  }

  async function changeActivation(user: UserAccount) {
    const isActive = !user.is_active;
    if (!isActive && !window.confirm(`Deactivate access for ${user.email}?`)) return;
    setSavingId(user.user_id); setNotice('');
    const { error } = await supabase.rpc('admin_set_account_activation', { p_user_id: user.user_id, p_is_active: isActive });
    if (error) {
      setNotice(error.message.includes('last active Super Admin') ? 'The last active Super Admin cannot be deactivated.' : 'Unable to change this account’s activation status.');
    } else {
      setUsers(current => current.map(row => row.user_id === user.user_id ? { ...row, is_active: isActive } : row));
      setNotice(`Account ${isActive ? 'reactivated' : 'deactivated'} for ${user.email}.`);
      void refresh();
    }
    setSavingId(null);
  }

  if (authorized === null || loading) return <main className="company-state">Loading internal user administration…</main>;
  if (!authorized) return <main className="company-page"><div className="topline"><div className="wrap top-inner"><span>PFOS · INTERNAL REVIEW</span><Link href="/review/applications">Review queue <ArrowRight size={13}/></Link></div></div><div className="wrap company-page-wrap review-page-wrap"><div className="review-access-denied"><ShieldCheck size={22}/><h1>Super Admin access required</h1><p>Only Super Admins can view internal accounts or change role assignments.</p><Link className="button button-navy" href="/review">Back to review workspace <ArrowRight size={15}/></Link></div></div></main>;

  return <main className="company-page"><div className="topline"><div className="wrap top-inner"><span>PFOS · INTERNAL REVIEW</span><Link href="/#member">Member workspace <ArrowRight size={13}/></Link></div></div><div className="wrap company-page-wrap review-page-wrap">
    <InternalWorkspaceNav role="super_admin"/>
    <div className="company-heading"><div className="company-title-icon"><Users size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> ADMINISTRATION</div><h1>{manageRoles ? 'Role Management' : 'User Management'}</h1><p>{manageRoles ? 'Assign a single internal role to registered PFOS user accounts.' : 'View registered PFOS accounts and manage workspace access.'}</p></div></div>
    <div className="internal-user-policy"><ShieldCheck size={15}/><span>{manageRoles ? 'Only Super Admins can manage roles. Changes take effect immediately and are checked again by the database.' : 'Only Super Admins can deactivate or reactivate accounts. Deactivation blocks workspace access without deleting records.'}</span></div>
    {notice && <p className="notice-text internal-user-notice" role="status">{notice}</p>}
    <div className="internal-user-list-head"><span>ACCOUNT</span><span>ASSIGNED ROLE</span><span>{manageRoles ? 'CHANGE ROLE' : 'ACCESS'}</span></div>
    {loading ? <div className="projects-empty">Loading accounts…</div> : users.length ? <div className="internal-user-list">{users.map(user => {
      const selectedRole = pendingRoles[user.user_id] ?? user.role ?? '';
      return <article className="internal-user-row" key={user.user_id}><div className="internal-user-account"><b>{user.full_name || user.email}</b><small>{user.full_name ? user.email : 'Registered PFOS account'}</small><small>Account created {new Date(user.account_created_at).toLocaleDateString()}</small></div><div><span className={`internal-role-pill${user.role === 'super_admin' ? ' admin' : ''}`}>{roles.find(role => role.value === user.role)?.label ?? 'Not assigned'}</span></div><div className={`internal-user-actions${manageRoles ? '' : ' flex-wrap'}`}>{manageRoles ? <><select aria-label={`Role for ${user.email}`} value={selectedRole} onChange={event => setPendingRoles(current => ({ ...current, [user.user_id]: event.target.value }))}><option value="" disabled>Select a role</option>{roles.map(role => <option value={role.value} key={role.value}>{role.label}</option>)}</select><button className="button button-navy" onClick={() => assignRole(user)} disabled={!selectedRole || selectedRole === user.role || savingId === user.user_id}>{savingId === user.user_id ? 'Saving…' : 'Save role'}</button></> : <><span className={user.is_active ? "rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-900" : "rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900"}>{user.is_active ? 'Active' : 'Deactivated'}</span><button type="button" className="rounded-lg border border-[var(--line)] px-3 py-2 text-xs font-semibold text-[var(--navy)] hover:bg-[var(--paper)] disabled:opacity-50" onClick={() => changeActivation(user)} disabled={savingId !== null}>{savingId === user.user_id ? 'Saving…' : user.is_active ? 'Deactivate' : 'Reactivate'}</button><Link className="company-card-link" href="/review/roles">Manage roles <ArrowRight size={14}/></Link></>}</div></article>;
    })}</div> : <div className="projects-empty"><b>No user accounts found</b><p>Registered PFOS accounts will appear here.</p></div>}
    <p className="company-disclaimer">{manageRoles ? 'Role changes grant access to internal review tools. Account credentials and applicant-owned records are not changed by this page.' : 'Reactivation restores workspace access without changing the account’s assigned role.'}</p>
  </div></main>;
}
