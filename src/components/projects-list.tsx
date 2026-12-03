'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, FolderKanban, Plus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { projectColumns } from '@/lib/business-records';
import { BusinessRecordTable, type BusinessRow } from '@/components/business-record-table';

export function ProjectsList() {
  const [projects, setProjects] = useState<BusinessRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [company, setCompany] = useState(false);
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) { setLoading(false); return; }
      const [{ data: companyProfile }, { data: rows }] = await Promise.all([
        supabase.from('company_profiles').select('id,company_name').eq('user_id', data.user.id).maybeSingle(),
        supabase.from('projects').select('id,project_name,country,industry,funding_requirement,project_status,created_at').eq('user_id', data.user.id).order('created_at', { ascending: false }),
      ]);
      setCompany(Boolean(companyProfile));
      setProjects((rows ?? []).map(row => ({ key: row.id, href: `/projects/${row.id}`, values: { project: row.project_name, company: companyProfile?.company_name, industry: row.industry, country: row.country, funding: row.funding_requirement, status: row.project_status } })));
      setLoading(false);
    });
  }, []);
  return <main className="company-page"><div className="topline"><div className="wrap top-inner"><span>Independent project finance facilitation · Indonesia</span><Link href="/#member">Member workspace <ArrowRight size={13}/></Link></div></div><div className="wrap company-page-wrap">
    <Link className="company-back" href="/#member"><ArrowLeft size={14}/> Back to dashboard</Link>
    <div className="company-heading"><div className="company-title-icon"><FolderKanban size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> PROJECT WORKSPACE</div><h1>Your projects</h1><p>Review your company’s projects, funding requirements, and current status.</p></div></div>
    <div className="project-list-toolbar"><span>{projects.length} {projects.length === 1 ? 'project' : 'projects'}</span>{company && <Link className="button button-navy" href="/projects/new">Add project <Plus size={15}/></Link>}</div>
    {loading ? <div className="projects-empty">Loading projects…</div> : !company ? <div className="projects-empty"><b>Set up your company profile first</b><p>Projects are associated with your company. Create a company profile before submitting a project.</p><Link className="button button-navy" href="/company-profile">Create company profile <ArrowRight size={15}/></Link></div> : <BusinessRecordTable rows={projects} columns={projectColumns} name="projects" emptyMessage="No projects yet. Use Add project to submit your first project."/>}
  </div></main>;
}
