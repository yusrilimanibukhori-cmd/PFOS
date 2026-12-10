'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { calculateReadiness, getRequirementMatrix, type UploadedRequirementDocument } from '@/lib/document-readiness';

type ProjectInfo = { industry: string; project_type: string };

type Props = {
  applicationId: string;
  mode: 'applicant' | 'reviewer';
  industry?: string;
  projectType?: string;
  documents?: UploadedRequirementDocument[];
  loading?: boolean;
};

export function DocumentReadinessPanel({ applicationId, mode, industry, projectType, documents, loading: documentsLoading }: Props) {
  const [project, setProject] = useState<ProjectInfo | null>(null);
  const [uploaded, setUploaded] = useState<UploadedRequirementDocument[]>(documents ?? []);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (industry && projectType && documents) {
      setProject({ industry, project_type: projectType });
      setUploaded(documents);
      setLoading(false);
      return;
    }
    let active = true;
    async function load() {
      const { data: application } = await supabase.from('funding_applications').select('project_id').eq('id', applicationId).maybeSingle();
      if (!application) { if (active) setLoading(false); return; }
      const [{ data: projectRow }, { data: documentRows }] = await Promise.all([
        supabase.from('projects').select('industry,project_type').eq('id', application.project_id).maybeSingle(),
        supabase.from('funding_application_documents').select('storage_path').eq('application_id', applicationId),
      ]);
      if (active) {
        setProject(projectRow);
        setUploaded(documentRows ?? []);
        setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [applicationId, industry, projectType, documents]);

  if (loading || documentsLoading || !project) return <section className="document-readiness"><p>Loading document requirements…</p></section>;
  const requirements = getRequirementMatrix(project.industry, project.project_type);
  const readiness = calculateReadiness(requirements, uploaded);
  const statusClass = readiness.score >= 90 ? 'ready' : readiness.score >= 70 ? 'conditional' : 'incomplete';

  return <section className="document-readiness" aria-label="Document readiness">
    <div className="readiness-heading"><div><span className="dash-label">DOCUMENT REQUIREMENT MATRIX</span><h3>Executive readiness</h3><p>{project.industry} · {project.project_type}</p></div><span className={`readiness-score ${statusClass}`}><b>{readiness.score}%</b><small>{readiness.status}</small></span></div>
    <div className="readiness-stats"><div><b>{readiness.requiredCount}</b><span>Required Documents</span></div><div><b>{readiness.uploadedCount}</b><span>Uploaded</span></div><div><b>{readiness.missingCount}</b><span>Missing</span></div><div><b>{readiness.completeness}%</b><span>Completeness</span></div></div>
    <div className="readiness-categories">{readiness.categoryScores.map(category => <div key={category.group}><span>{category.group}</span><b>{category.score}% <small>{category.uploaded}/{category.required}</small></b><div className="readiness-track"><i style={{ width: `${category.score}%` }}/></div></div>)}</div>
    {mode === 'reviewer' ? <div className="readiness-missing"><b>Missing required documents</b>{readiness.missing.length ? <ul>{readiness.missing.map(item => <li key={item.id}>{item.name} <span>{item.group}</span></li>)}</ul> : <p>All required documents are uploaded.</p>}</div> : <div className="readiness-checklists">{(['required', 'recommended'] as const).map(kind => <div key={kind}><b>{kind === 'required' ? 'Required Documents' : 'Recommended Documents'}</b><ul>{requirements.filter(item => kind === 'required' ? item.required : item.recommended).map(item => {
      const isUploaded = readiness.uploadedIds.has(item.id);
      return <li key={item.id}><span className={isUploaded ? 'uploaded' : 'missing'} aria-label={isUploaded ? 'Uploaded' : 'Missing'}>{isUploaded ? '✓' : '○'}</span><span>{item.name}</span><small>{item.group}</small></li>;
    })}</ul></div>)}</div>}
  </section>;
}
