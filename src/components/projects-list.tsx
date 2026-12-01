'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, FolderKanban, Plus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

type Project = { id: string; project_name: string; project_type: string; country: string; industry: string; funding_requirement: string; project_status: string; created_at: string };

export function ProjectsList() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [company, setCompany] = useState(false);
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) { setLoading(false); return; }
      const [{ data: companyProfile }, { data: rows }] = await Promise.all([
        supabase.from('company_profiles').select('id').eq('user_id', data.user.id).maybeSingle(),
        supabase.from('projects').select('id,project_name,project_type,country,industry,funding_requirement,project_status,created_at').eq('user_id', data.user.id).order('created_at', { ascending: false }),
      ]);
      setCompany(Boolean(companyProfile)); setProjects(rows ?? []); setLoading(false);
    });
  }, []);

  return <main className="company-page"><div className="topline"><div className="wrap top-inner"><span>Independent project finance facilitation · Indonesia</span><Link href="/#member">Member workspace <ArrowRight size={13}/></Link></div></div><div className="wrap company-page-wrap">
    <Link className="company-back" href="/#member"><ArrowLeft size={14}/> Back to dashboard</Link>
    <div className="company-heading"><div className="company-title-icon"><FolderKanban size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> PROJECT WORKSPACE</div><h1>Your projects</h1><p>Create multiple projects connected to your company profile and review their current status.</p></div></div>
    <div className="project-list-toolbar"><span>{projects.length} {projects.length === 1 ? 'project' : 'projects'}</span>{company && <Link className="button button-navy" href="/projects/new">Add project <Plus size={15}/></Link>}</div>
    {!company ? <div className="projects-empty"><b>Set up your company profile first</b><p>Projects are associated with your company. Create a company profile before submitting a project.</p><Link className="button button-navy" href="/company-profile">Create company profile <ArrowRight size={15}/></Link></div> : loading ? <div className="projects-empty">Loading projects…</div> : projects.length ? <div className="projects-grid">{projects.map(project => <Link className="project-card" key={project.id} href={`/projects/${project.id}`}><div className="project-card-head"><span>{project.project_type}</span><span className={`status-pill status-${project.project_status}`}>{project.project_status.replaceAll('_', ' ')}</span></div><h2>{project.project_name}</h2><p>{project.industry} · {project.country}</p><div className="project-card-bottom"><span>Funding requirement <b>{project.funding_requirement}</b></span><span>View details <ArrowRight size={13}/></span></div></Link>)}</div> : <div className="projects-empty"><b>No projects yet</b><p>Submit a project overview to begin using your project workspace.</p><Link className="button button-navy" href="/projects/new">Create first project <ArrowRight size={15}/></Link></div>}
  </div></main>;
}
