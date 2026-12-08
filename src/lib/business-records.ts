import { supabase } from '@/integrations/supabase/client';
import type { BusinessColumn, BusinessRow } from '@/components/business-record-table';

export const applicationColumns: BusinessColumn[] = [
  { key: 'number', label: 'Application Number' },
  { key: 'company', label: 'Company Name', filter: true },
  { key: 'project', label: 'Project Name' },
  { key: 'introducer', label: 'Capital Introducer Name', filter: true },
  { key: 'industry', label: 'Industry', filter: true },
  { key: 'funding', label: 'Funding Amount', kind: 'money' },
  { key: 'status', label: 'Current Status', kind: 'status', filter: true },
  { key: 'updated', label: 'Last Updated', kind: 'date' },
];
export const projectColumns: BusinessColumn[] = [
  { key: 'project', label: 'Project Name' }, { key: 'company', label: 'Company', filter: true },
  { key: 'industry', label: 'Industry', filter: true }, { key: 'country', label: 'Country', filter: true },
  { key: 'funding', label: 'Funding Requirement', kind: 'money' }, { key: 'status', label: 'Status', kind: 'status', filter: true },
];
export const companyColumns: BusinessColumn[] = [
  { key: 'company', label: 'Company Name' }, { key: 'industry', label: 'Industry', filter: true },
  { key: 'country', label: 'Country', filter: true }, { key: 'contact', label: 'Contact Person' },
];
export const documentColumns: BusinessColumn[] = [
  { key: 'file', label: 'File Name' }, { key: 'category', label: 'Category', filter: true },
  { key: 'uploaded', label: 'Upload Date', kind: 'date' }, { key: 'uploader', label: 'Uploaded By', filter: true },
  { key: 'size', label: 'File Size' },
];

export async function loadBusinessApplications(applicationId?: string): Promise<BusinessRow[]> {
  let query = supabase.from('funding_applications').select('id,application_number,project_id,status,updated_at,created_at,funding_purpose,expected_tenor_months,use_of_funds').order('created_at', { ascending: false });
  if (applicationId) query = query.eq('id', applicationId);
  const { data: apps, error } = await query;
  if (error) throw error;
  if (!apps?.length) return [];
  const { data: projects } = await supabase.from('projects').select('id,project_name,industry,country,funding_requirement,company_profile_id').in('id', [...new Set(apps.map(app => app.project_id))]);
  const companyIds = [...new Set((projects ?? []).map(project => project.company_profile_id))];
  const { data: companies } = companyIds.length ? await supabase.from('company_profiles').select('id,company_name,referral_id').in('id', companyIds) : { data: [] };
  const referralIds = (companies ?? []).map(company => company.referral_id).filter((id): id is string => !!id);
  const { data: referrals } = referralIds.length ? await supabase.from('company_referrals').select('id,introduced_by').in('id', referralIds) : { data: [] };
  const userIds = [...new Set((referrals ?? []).map(referral => referral.introduced_by))];
  const { data: profiles } = userIds.length ? await supabase.from('profiles').select('id,full_name').in('id', userIds) : { data: [] };
  return apps.map(app => {
    const project = projects?.find(project => project.id === app.project_id);
    const company = companies?.find(company => company.id === project?.company_profile_id);
    const referral = referrals?.find(referral => referral.id === company?.referral_id);
    const introducer = profiles?.find(profile => profile.id === referral?.introduced_by);
    return { key: app.id, values: { number: app.application_number, company: company?.company_name, project: project?.project_name, industry: project?.industry, country: project?.country, funding: project?.funding_requirement, introducer: introducer?.full_name || (company && !company.referral_id ? 'Not linked' : 'Not available under current access'), status: app.status, updated: app.updated_at ?? app.created_at, funding_purpose: app.funding_purpose, expected_tenor_months: app.expected_tenor_months?.toString(), use_of_funds: app.use_of_funds } };
  });
}
