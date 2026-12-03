'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Building2, CalendarDays, MapPin } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { RecordStatusBadge } from '@/components/record-status-badge';
import { FundingApplicationPanel } from '@/components/funding-application-panel';

type Project = { id: string; project_name: string; project_type: string; country: string; industry: string; funding_requirement: string; project_description: string; project_status: string; created_at: string; company_profile_id: string };

export function ProjectDetail({ projectId }: { projectId: string }) {
  const [project, setProject] = useState<Project | null>(null);
  const [company, setCompany] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) { setLoading(false); return; }
      const { data: row } = await supabase.from('projects').select('id,project_name,project_type,country,industry,funding_requirement,project_description,project_status,created_at,company_profile_id').eq('id', projectId).eq('user_id', data.user.id).maybeSingle();
      if (row) {
        setProject(row);
        const { data: companyProfile } = await supabase.from('company_profiles').select('company_name').eq('id', row.company_profile_id).maybeSingle();
        setCompany(companyProfile?.company_name ?? '');
      }
      setLoading(false);
    });
  }, [projectId]);

  if (loading) return <div className="company-state">Loading project…</div>;
  if (!project) return <div className="company-state"><h2>Project not found</h2><p>This project may not exist or may not be available in your account.</p><Link className="button button-navy" href="/projects">Return to projects <ArrowRight size={15}/></Link></div>;

  return <main className="company-page"><div className="topline"><div className="wrap top-inner"><span>Independent project finance facilitation · Indonesia</span><Link href="/#member">Member workspace <ArrowRight size={13}/></Link></div></div><div className="wrap company-page-wrap project-detail-wrap">
    <Link className="company-back" href="/projects"><ArrowLeft size={14}/> Back to projects</Link>
    <div className="company-heading"><div className="company-title-icon"><Building2 size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> PROJECT DETAILS</div><h1>{project.project_name}</h1><p>{company}</p></div></div>
    <div className="project-detail-card"><div className="project-detail-top"><RecordStatusBadge status={project.project_status}/><span><CalendarDays size={14}/> Submitted {new Date(project.created_at).toLocaleDateString()}</span></div><div className="project-detail-grid"><div><small>PROJECT TYPE</small><b>{project.project_type}</b></div><div><small>COUNTRY</small><b><MapPin size={14}/>{project.country}</b></div><div><small>INDUSTRY</small><b>{project.industry}</b></div><div><small>FUNDING REQUIREMENT</small><b>{project.funding_requirement}</b></div></div><div className="project-description"><small>PROJECT DESCRIPTION</small><p>{project.project_description}</p></div></div>
    <FundingApplicationPanel projectId={project.id}/>
    <p className="company-disclaimer">Project details are provided for facilitation purposes only. KCCSPI does not provide direct funding or guarantee an outcome.</p>
  </div></main>;
}
