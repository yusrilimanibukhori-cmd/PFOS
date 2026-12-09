import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.119.2';

const corsHeaders = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const headers = { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const response = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });

type App = { id: string; project_id: string; application_number: string; status: string; created_at: string; introducer_id?: string };
type Project = { id: string; project_name: string; company_profile_id: string; industry: string };
type Company = { id: string; company_name: string; referral_id: string | null };
type Referral = { id: string; introduced_by: string };
type Profile = { id: string; full_name: string | null };
type Meeting = { id: string; status: string; scheduled_at: string };
type DemoRow = { id: string; batch_id: string; entity_type: string; record_data: Record<string, string> };
const statusNames = ['draft', 'submitted', 'preliminary_review', 'document_verification', 'readiness_assessment', 'management_review', 'meeting_scheduled', 'due_diligence', 'funding_consideration', 'approved', 'rejected', 'on_hold'];
const label = (value: string) => value.replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase());

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return response({ error: 'Method not allowed' }, 405);
  const authHeader = req.headers.get('Authorization');
  const token = authHeader?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return response({ error: 'Authentication required' }, 401);
  try {
    const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: auth, error: authError } = await client.auth.getUser(token);
    if (authError || !auth.user) return response({ error: 'Invalid or expired session' }, 401);
    const { data: profile, error: profileError } = await client.from('profiles').select('is_active').eq('id', auth.user.id).maybeSingle();
    if (profileError) throw profileError;
    if (!profile?.is_active) return response({ error: 'Your account has been deactivated. Please contact the PFOS administrator.' }, 403);
    const { data: access, error: roleError } = await client.from('internal_user_roles').select('role').eq('user_id', auth.user.id).maybeSingle();
    if (roleError) throw roleError;
    if (access?.role !== 'super_admin') {
      console.warn('[executive-control-tower] Request without Super Admin access rejected');
      return response({ error: 'Super Admin access required' }, 403);
    }
    console.info('[executive-control-tower] Loading read-only Super Admin analytics');
    async function allRows<T>(table: string, fields: string, role?: string): Promise<T[]> {
      const rows: T[] = [];
      for (let offset = 0; ; offset += 1000) {
        let query = client.from(table).select(fields).order('id').range(offset, offset + 999);
        if (role) query = query.eq('role', role);
        const { data, error } = await query;
        if (error) throw error;
        rows.push(...(data ?? []) as unknown as T[]);
        if ((data?.length ?? 0) < 1000) return rows;
      }
    }
    async function count(table: string) {
      const { count, error } = await client.from(table).select('id', { count: 'exact', head: true });
      if (error) throw error;
      return count ?? 0;
    }
    const [apps, projects, companies, referrals, introducers, meetings, documentCount, leadCount, documentsResult, historyResult, leadsResult, auditResult, demoRows] = await Promise.all([
      allRows<App>('funding_applications', 'id,project_id,application_number,status,created_at'),
      allRows<Project>('projects', 'id,project_name,company_profile_id,industry'),
      allRows<Company>('company_profiles', 'id,company_name,referral_id'),
      allRows<Referral>('company_referrals', 'id,introduced_by'),
      allRows<Profile>('profiles', 'id,full_name', 'capital_introducer'),
      allRows<Meeting>('application_meetings', 'id,status,scheduled_at'),
      count('funding_application_documents'), count('contact_leads'),
      client.from('funding_application_documents').select('id,application_id,file_name,category,uploaded_at').order('uploaded_at', { ascending: false }).limit(6),
      allRows<{ id: string; application_id: string; status: string; changed_at: string }>('funding_application_status_history', 'id,application_id,status,changed_at'),
      client.from('contact_leads').select('id,name,organization,submitted_at').order('submitted_at', { ascending: false }).limit(6),
      client.from('application_audit_logs').select('id,application_id,summary,entity_type,created_at').order('created_at', { ascending: false }).limit(6),
      allRows<DemoRow>('demo_data_records', 'id,batch_id,entity_type,record_data'),
    ]);
    for (const result of [documentsResult, leadsResult, auditResult]) if (result.error) throw result.error;
    const demoGroup = (entity: string) => demoRows.filter(row => row.entity_type === entity);
    // Demo record keys are batch-local, not live-table IDs.
    const demoId = (row: DemoRow, key: string) => `demo:${row.batch_id}:${key}`;
    const demoApps: App[] = demoGroup('applications').map(row => ({
      id: demoId(row, row.record_data.record_key),
      project_id: demoId(row, row.record_data.project_key),
      application_number: row.record_data.application_number,
      status: row.record_data.status,
      created_at: row.record_data.created_at,
      introducer_id: demoId(row, row.record_data.introducer_key),
    }));
    const analyticsApps = [...apps, ...demoApps];
    const analyticsProjects: Project[] = [...projects, ...demoGroup('projects').map(row => ({
      id: demoId(row, row.record_data.record_key),
      project_name: row.record_data.project_name,
      company_profile_id: '',
      industry: row.record_data.industry || 'Unspecified',
    }))];
    const analyticsIntroducers: Profile[] = [...introducers, ...demoGroup('capital_introducers').map(row => ({
      id: demoId(row, row.record_data.record_key), full_name: row.record_data.name,
    }))];
    const analyticsMeetings: Meeting[] = [...meetings, ...demoGroup('meetings').map(row => ({
      id: demoId(row, row.record_data.record_key), status: row.record_data.status, scheduled_at: row.record_data.scheduled_at,
    }))];
    const now = new Date();
    const months = Array.from({ length: 12 }, (_, index) => {
      const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + index, 1));
      return { key: date.toISOString().slice(0, 7), month: date.toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' }), submissions: 0, scheduled: 0, cancelled: 0 };
    });
    const firstSubmissions = new Map<string, string>();
    for (const event of historyResult) {
      if (event.status !== 'submitted') continue;
      const previous = firstSubmissions.get(event.application_id);
      if (!previous || event.changed_at < previous) firstSubmissions.set(event.application_id, event.changed_at);
    }
    // Demo fixtures have creation timestamps but no status-history records.
    for (const app of demoApps) {
      if (app.status !== 'draft') firstSubmissions.set(app.id, app.created_at);
    }
    for (const date of firstSubmissions.values()) {
      const month = months.find(month => month.key === date.slice(0, 7));
      if (month) month.submissions++;
    }
    for (const meeting of analyticsMeetings) {
      const month = months.find(month => month.key === meeting.scheduled_at.slice(0, 7));
      if (month) { if (meeting.status === 'scheduled') month.scheduled++; else if (meeting.status === 'cancelled') month.cancelled++; }
    }
    const distribution = statusNames.map(status => ({ status, name: label(status), value: analyticsApps.filter(app => app.status === status).length }));
    const approved = analyticsApps.filter(app => app.status === 'approved').length;
    const rejected = analyticsApps.filter(app => app.status === 'rejected').length;
    const byProject = new Map(projects.map(project => [project.id, project]));
    const byCompany = new Map(companies.map(company => [company.id, company]));
    const byReferral = new Map(referrals.map(referral => [referral.id, referral]));
    const byApp = new Map(apps.map(app => [app.id, app]));
    const industries = new Map<string, number>();
    for (const project of analyticsProjects) industries.set(project.industry || 'Unspecified', (industries.get(project.industry || 'Unspecified') ?? 0) + 1);
    const leaderboard = analyticsIntroducers.map(introducer => {
      const attributed = analyticsApps.filter(app => {
        if (app.introducer_id) return app.introducer_id === introducer.id;
        const company = byCompany.get(byProject.get(app.project_id)?.company_profile_id ?? '');
        return byReferral.get(company?.referral_id ?? '')?.introduced_by === introducer.id;
      });
      return { name: introducer.full_name || 'Unnamed capital introducer', referrals: referrals.filter(referral => referral.introduced_by === introducer.id).length, applications: attributed.length, approved: attributed.filter(app => app.status === 'approved').length };
    }).sort((a, b) => b.applications - a.applications || b.referrals - a.referrals || a.name.localeCompare(b.name)).slice(0, 5);
    const pipeline = [
      { name: 'Intake', statuses: ['draft', 'submitted'] },
      { name: 'Review', statuses: ['preliminary_review', 'document_verification', 'readiness_assessment', 'management_review'] },
      { name: 'Engagement', statuses: ['meeting_scheduled', 'due_diligence', 'funding_consideration'] },
      { name: 'Approved', statuses: ['approved'] },
    ].map(stage => ({ name: stage.name, value: analyticsApps.filter(app => stage.statuses.includes(app.status)).length }));
    const activity = {
      applications: [...apps].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6).map(app => {
        const project = byProject.get(app.project_id);
        return { id: app.id, title: app.application_number, detail: [byCompany.get(project?.company_profile_id ?? '')?.company_name, project?.project_name].filter(Boolean).join(' · '), date: app.created_at, status: app.status, href: `/review/applications/${app.id}` };
      }),
      statuses: [...historyResult].sort((a, b) => b.changed_at.localeCompare(a.changed_at)).slice(0, 6).map(row => ({ id: row.id, title: byApp.get(row.application_id)?.application_number ?? 'Application', detail: `Status changed to ${label(row.status)}`, date: row.changed_at, status: row.status, href: `/review/applications/${row.application_id}` })),
      documents: (documentsResult.data ?? []).map(row => ({ id: row.id, title: row.file_name, detail: `${row.category} · ${byApp.get(row.application_id)?.application_number ?? 'Application'}`, date: row.uploaded_at, href: `/review/applications/${row.application_id}#review-documents` })),
      leads: (leadsResult.data ?? []).map(row => ({ id: row.id, title: row.name, detail: row.organization || 'New website enquiry', date: row.submitted_at, href: '/review/leads' })),
      audit: (auditResult.data ?? []).map(row => ({ id: row.id, title: row.summary, detail: label(row.entity_type), date: row.created_at, href: row.application_id ? `/review/applications/${row.application_id}` : '/review/audit-logs' })),
    };
    console.info('[executive-control-tower] Analytics calculated', { liveApplications: apps.length, demoApplications: demoApps.length, projects: analyticsProjects.length });
    return response({ updatedAt: now.toISOString(), counts: { companies: companies.length + demoGroup('companies').length, projects: analyticsProjects.length, applications: analyticsApps.length, documents: documentCount + demoGroup('documents').length, introducers: analyticsIntroducers.length, meetings: analyticsMeetings.length, leads: leadCount }, distribution, pipeline, industries: [...industries].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value), leaderboard, months, approval: { approved, rejected, rate: approved + rejected ? approved / (approved + rejected) * 100 : null }, upcomingMeetings: analyticsMeetings.filter(meeting => meeting.status === 'scheduled' && Date.parse(meeting.scheduled_at) >= now.getTime()).length, activity });
  } catch (error) {
    console.error('[executive-control-tower] Analytics request failed', { message: error instanceof Error ? error.message : 'Database request failed' });
    return response({ error: 'Unable to load executive analytics. Please retry.' }, 500);
  }
});
