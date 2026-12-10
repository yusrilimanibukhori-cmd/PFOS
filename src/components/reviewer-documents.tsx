'use client';

import { useEffect, useState } from 'react';
import { Download, Eye } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { BusinessRecordTable } from '@/components/business-record-table';
import { documentColumns } from '@/lib/business-records';
import { DocumentReadinessPanel } from '@/components/document-readiness';

type ReviewerDocument = { id: string; user_id: string; file_name: string; storage_path: string; category: string; content_type: string; file_size: number; uploaded_at: string; uploaded_by?: string };
type ProjectInfo = { industry: string; project_type: string };

export function ReviewerDocuments({ applicationId }: { applicationId: string }) {
  const [documents, setDocuments] = useState<ReviewerDocument[]>([]);
  const [project, setProject] = useState<ProjectInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    let alive = true;
    async function load() {
      const { data: application } = await supabase.from('funding_applications').select('project_id').eq('id', applicationId).maybeSingle();
      const [{ data }, { data: projectRow }] = await Promise.all([
        supabase.from('funding_application_documents').select('id,user_id,file_name,storage_path,category,content_type,file_size,uploaded_at').eq('application_id', applicationId).order('uploaded_at', { ascending: false }),
        application ? supabase.from('projects').select('industry,project_type').eq('id', application.project_id).maybeSingle() : Promise.resolve({ data: null }),
      ]);
      const rows = (data ?? []) as ReviewerDocument[];
      const userIds = [...new Set(rows.map(row => row.user_id))];
      const { data: profiles } = userIds.length ? await supabase.from('profiles').select('id,full_name').in('id', userIds) : { data: [] };
      if (alive) { setProject(projectRow); setDocuments(rows.map(row => ({ ...row, uploaded_by: profiles?.find(profile => profile.id === row.user_id)?.full_name || 'Applicant (name unavailable)' }))); setLoading(false); }
    }
    load();
    return () => { alive = false; };
  }, [applicationId]);

  async function openDocument(document: ReviewerDocument, download = false) {
    const { data, error } = await supabase.storage.from('funding-application-documents').createSignedUrl(document.storage_path, 60, download ? { download: document.file_name } : undefined);
    if (error || !data?.signedUrl) { setNotice('Unable to open this document. Check that your internal access is active.'); return; }
    if (download) {
      const anchor = window.document.createElement('a');
      anchor.href = data.signedUrl;
      anchor.download = document.file_name;
      anchor.rel = 'noreferrer';
      anchor.click();
    } else {
      window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
    }
  }

  return <section className="documents-section reviewer-documents" id="review-documents">
    <div className="documents-heading"><div><span className="dash-label">APPLICANT FILES · READ ONLY</span><h2>Documents</h2><p>Uploaded application files are available for review and download. Applicant-owned files cannot be changed here.</p></div></div>
    {project && <DocumentReadinessPanel applicationId={applicationId} mode="reviewer" industry={project.industry} projectType={project.project_type} documents={documents} loading={loading}/>}
    {notice && <p className="document-notice">{notice}</p>}
    {loading ? <div className="documents-empty">Loading application documents…</div> : <BusinessRecordTable name="documents" columns={documentColumns} initialSort="uploaded" rows={documents.map(document => ({ key: document.id, values: { file: document.file_name, category: document.category, uploaded: document.uploaded_at, uploader: document.uploaded_by, size: (document.file_size / 1024 / 1024).toFixed(2) + ' MB' }, actions: <div className="document-actions"><button type="button" onClick={() => openDocument(document)} aria-label={`View ${document.file_name}`} title="View document"><Eye size={15}/></button><button type="button" onClick={() => openDocument(document, true)} aria-label={`Download ${document.file_name}`} title="Download document"><Download size={15}/></button></div> }))}/>}
    <p className="documents-disclaimer">Access is restricted to Managers and Super Admins. This section does not provide upload, replacement, or deletion controls.</p>
  </section>;
}
