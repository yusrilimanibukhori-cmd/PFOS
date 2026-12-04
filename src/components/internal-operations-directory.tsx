'use client';

import { useEffect, useState } from 'react';
import { ClipboardList } from 'lucide-react';
import { BusinessRecordTable, type BusinessColumn, type BusinessRow } from '@/components/business-record-table';
import { InternalWorkspaceGate, WorkspaceFrame } from '@/components/internal-workspace-gate';
import { InternalWorkspaceNav } from '@/components/internal-workspace-nav';
import { companyColumns, documentColumns, projectColumns } from '@/lib/business-records';
import { supabase } from '@/integrations/supabase/client';

const directories = {
  companies: { title: 'Companies', columns: companyColumns },
  projects: { title: 'Projects', columns: projectColumns },
  introducers: { title: 'Capital Introducers', columns: [{ key: 'name', label: 'Name' }, { key: 'created', label: 'Registered', kind: 'date' }] },
  documents: { title: 'Documents', columns: [...documentColumns.filter(column => column.key !== 'uploader'), { key: 'application', label: 'Application' }] },
} satisfies Record<string, { title: string; columns: BusinessColumn[] }>;

type Directory = keyof typeof directories;

async function loadDirectory(directory: Directory): Promise<BusinessRow[]> {
  if (directory === 'companies') {
    const { data, error } = await supabase.from('company_profiles').select('id,company_name,industry,country,contact_person').order('company_name');
    if (error) throw error;
    return data.map(row => ({ key: row.id, values: { company: row.company_name, industry: row.industry, country: row.country, contact: row.contact_person } }));
  }
  if (directory === 'projects') {
    const { data, error } = await supabase.from('projects').select('id,project_name,company_profiles(company_name),industry,country,funding_requirement,project_status').order('project_name');
    if (error) throw error;
    const projects = data as unknown as { id: string; project_name: string; company_profiles: { company_name: string } | null; industry: string; country: string; funding_requirement: string; project_status: string }[];
    return projects.map(row => ({ key: row.id, values: { project: row.project_name, company: row.company_profiles?.company_name, industry: row.industry, country: row.country, funding: row.funding_requirement, status: row.project_status } }));
  }
  if (directory === 'introducers') {
    const { data, error } = await supabase.from('profiles').select('id,full_name,created_at').eq('role', 'capital_introducer').order('full_name');
    if (error) throw error;
    return data.map(row => ({ key: row.id, values: { name: row.full_name || 'Name not provided', created: row.created_at } }));
  }
  const { data, error } = await supabase.from('funding_application_documents').select('id,application_id,file_name,category,uploaded_at,file_size,funding_applications(application_number)').order('uploaded_at', { ascending: false });
  if (error) throw error;
  const documents = data as unknown as { id: string; application_id: string; file_name: string; category: string; uploaded_at: string; file_size: number; funding_applications: { application_number: string } | null }[];
  return documents.map(row => ({ key: row.id, href: `/review/applications/${row.application_id}#review-documents`, values: { file: row.file_name, category: row.category, uploaded: row.uploaded_at, size: `${(row.file_size / 1024 / 1024).toFixed(2)} MB`, application: row.funding_applications?.application_number } }));
}

function DirectoryRecords({ directory }: { directory: Directory }) {
  const [rows, setRows] = useState<BusinessRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const { title, columns } = directories[directory];
  useEffect(() => {
    let active = true;
    loadDirectory(directory).then(records => { if (active) setRows(records); }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [directory]);
  if (failed) return <div role="alert" className="projects-empty">Unable to load {title.toLowerCase()}. Refresh to try again.</div>;
  if (!rows) return <div role="status" className="projects-empty">Loading {title.toLowerCase()}…</div>;
  return <BusinessRecordTable rows={rows} columns={columns} name={title.toLowerCase()} emptyMessage={`No ${title.toLowerCase()} found.`}/>;
}

export function InternalOperationsDirectory({ directory }: { directory: Directory }) {
  return <InternalWorkspaceGate render={role => <WorkspaceFrame>
    <InternalWorkspaceNav role={role}/>
    <div className="company-heading"><div className="company-title-icon"><ClipboardList size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> INTERNAL REVIEW WORKSPACE</div><h1>{directories[directory].title}</h1></div></div>
    <DirectoryRecords key={directory} directory={directory}/>
  </WorkspaceFrame>}/>;
}
