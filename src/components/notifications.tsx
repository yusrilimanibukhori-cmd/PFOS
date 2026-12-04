'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { InternalWorkspaceNav } from '@/components/internal-workspace-nav';
import type { InternalRole } from '@/lib/internal-roles';
import { ArrowLeft, ArrowRight, Bell, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

type Notification = { id: string; application_id: string | null; notification_type: string; title: string; message: string; read_at: string | null; created_at: string };

export function NotificationsPage({ role }: { role?: InternalRole }) {
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  async function load() {
    const { data, error } = await supabase.from('user_notifications').select('id,application_id,notification_type,title,message,read_at,created_at').order('created_at', { ascending: false });
    if (error) setLoadFailed(true);
    else setItems(data);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);
  const unread = items.filter(item => !item.read_at).length;
  async function markRead(item: Notification) {
    if (item.read_at) return;
    const now = new Date().toISOString();
    const { data, error } = await supabase.from('user_notifications').update({ read_at: now }).eq('id', item.id).select('id').maybeSingle();
    if (error || !data) {
      toast.error('Unable to mark this notification as read. Please try again.');
      return;
    }
    setItems(current => current.map(entry => entry.id === item.id ? { ...entry, read_at: now } : entry));
  }
  async function markAllRead() {
    setBusy(true);
    const now = new Date().toISOString();
    const { data, error } = await supabase.from('user_notifications').update({ read_at: now }).is('read_at', null).select('id');
    setBusy(false);
    if (error) {
      toast.error('Unable to mark notifications as read. Please try again.');
      return;
    }
    const updatedIds = new Set(data.map(item => item.id));
    setItems(current => current.map(entry => updatedIds.has(entry.id) ? { ...entry, read_at: now } : entry));
    if (items.some(item => !item.read_at && !updatedIds.has(item.id))) {
      toast.error('Could not confirm all notifications were marked as read. Refresh and try again.');
    }
  }
  return <main className="company-page"><div className="topline"><div className="wrap top-inner"><span>PFOS · NOTIFICATIONS</span><Link href="/#member">Member workspace <ArrowRight size={13}/></Link></div></div><div className="wrap company-page-wrap">
    {role && <InternalWorkspaceNav role={role}/>}
    <Link className="company-back" href={role ? '/review' : '/#member'}><ArrowLeft size={14}/> Back to dashboard</Link>
    <div className="company-heading"><div className="company-title-icon"><Bell size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> ACTIVITY CENTER</div><h1>Notifications</h1><p>Application and meeting updates for your PFOS workspace.</p></div></div>
    <div className="notifications-toolbar"><span>{loadFailed ? 'Unread count unavailable' : `${unread} unread`}</span><button onClick={markAllRead} disabled={!unread || busy}><CheckCheck size={14}/>{busy ? 'Updating…' : 'Mark all as read'}</button></div>
    {loading ? <div className="projects-empty">Loading notifications…</div> : loadFailed ? <div className="projects-empty" role="alert"><b>Unable to load notifications</b><p>Refresh the page to try again.</p></div> : items.length ? <div className="notifications-list">{items.map(item => {
      const href = item.notification_type === 'contact_lead' ? '/review/leads'
        : item.notification_type === 'project_intake' ? '/review/leads?tab=projects'
        : item.application_id ? `${item.notification_type === 'review_queue' ? '/review' : ''}/applications/${item.application_id}`
        : role ? '/review/notifications' : '/notifications';
      return <Link href={href} key={item.id} className={`notification-item${item.read_at ? '' : ' unread'}`} onClick={() => markRead(item)}><span className="notification-indicator"/><span className="notification-body"><b>{item.title}</b><span>{item.message}</span><time dateTime={item.created_at}>{new Date(item.created_at).toLocaleString()}</time></span><ArrowRight size={15}/></Link>;
    })}</div> : <div className="projects-empty"><b>You’re all caught up</b><p>Application and meeting updates will appear here.</p></div>}
  </div></main>;
}

export function NotificationsDashboardCard() {
  const [unread, setUnread] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  useEffect(() => {
    supabase.from('user_notifications').select('id', { count: 'exact', head: true }).is('read_at', null).then(({ count, error }) => {
      if (error) setLoadFailed(true);
      else setUnread(count ?? 0);
    });
  }, []);
  return <div className="company-dashboard-card"><div className="company-card-icon"><Bell size={18}/></div><div className="company-card-copy"><span className="dash-label">NOTIFICATIONS</span><b>{unread ? `${unread} unread update${unread === 1 ? '' : 's'}` : 'Application updates'}</b>{loadFailed ? <small role="alert">Unable to load unread notification count.</small> : <small>View application and meeting notifications.</small>}</div><Link className="company-card-link" href="/notifications">View updates <ArrowRight size={14}/></Link></div>;
}
