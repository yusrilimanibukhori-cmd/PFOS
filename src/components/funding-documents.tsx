'use client';

import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { Download, Eye, Trash2, Upload } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { BusinessRecordTable } from '@/components/business-record-table';
import { documentColumns } from '@/lib/business-records';
import { DocumentReadinessPanel } from '@/components/document-readiness';
import { getRequirementBucket, getRequirementMatrix } from '@/lib/document-readiness';

type Category = 'Corporate Documents' | 'Financial Documents' | 'Project Documents' | 'Legal Documents' | 'Supporting Documents';
type DocumentRecord = { id: string; user_id: string; file_name: string; storage_path: string; category: Category; content_type: string; file_size: number; uploaded_at: string; uploaded_by?: string };
const categories: Category[] = ['Corporate Documents', 'Financial Documents', 'Project Documents', 'Legal Documents', 'Supporting Documents'];
const allowedTypes = new Set(['application/pdf', 'image/jpeg', 'image/png', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/plain']);
const maxFileSize = 20 * 1024 * 1024;
type ProjectInfo = { industry: string; project_type: string };

export function FundingDocuments({ applicationId }: { applicationId: string }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [uploadedBy, setUploadedBy] = useState('');
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [project, setProject] = useState<ProjectInfo | null>(null);
  const [selectedRequirement, setSelectedRequirement] = useState('additional');
  const [category, setCategory] = useState<Category>(categories[0]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  async function loadDocuments() {
    const { data } = await supabase.from('funding_application_documents').select('id,user_id,file_name,storage_path,category,content_type,file_size,uploaded_at').eq('application_id', applicationId).order('uploaded_at', { ascending: false });
    const rows = (data ?? []) as DocumentRecord[];
    const uploaderIds = [...new Set(rows.map(row => row.user_id))];
    const { data: profiles } = uploaderIds.length ? await supabase.from('profiles').select('id,full_name').in('id', uploaderIds) : { data: [] };
    setDocuments(rows.map(row => ({ ...row, uploaded_by: profiles?.find(profile => profile.id === row.user_id)?.full_name ?? undefined })));
  }

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (data.user) {
        setUserId(data.user.id);
        const [{ data: profile }, { data: application }] = await Promise.all([
          supabase.from('profiles').select('full_name').eq('id', data.user.id).maybeSingle(),
          supabase.from('funding_applications').select('project_id').eq('id', applicationId).maybeSingle(),
        ]);
        setUploadedBy(profile?.full_name || data.user.email || 'You');
        if (application) {
          const { data: projectRow } = await supabase.from('projects').select('industry,project_type').eq('id', application.project_id).maybeSingle();
          setProject(projectRow);
        }
        await loadDocuments();
      }
      setLoading(false);
    });
  }, [applicationId]);

  async function uploadDocument(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !userId) return;
    if (!allowedTypes.has(file.type)) { setNotice('Choose a PDF, image, Word, Excel, or plain text document.'); return; }
    if (file.size > maxFileSize) { setNotice('Files must be 20 MB or smaller.'); return; }
    setBusy(true); setNotice('');
    const safeName = file.name.replace(/[^a-zA-Z0-9._ -]/g, '_').trim() || 'document';
    const requirements = project ? getRequirementMatrix(project.industry, project.project_type) : [];
    const selected = requirements.find(item => item.id === selectedRequirement);
    const categoryForUpload = selected ? getRequirementBucket(selected.group) as Category : category;
    const requirementFolder = selected?.id ?? 'additional';
    const storagePath = `${userId}/${applicationId}/${requirementFolder}/${crypto.randomUUID()}-${safeName}`;
    const { error: uploadError } = await supabase.storage.from('funding-application-documents').upload(storagePath, file, { contentType: file.type, upsert: false });
    if (uploadError) { setNotice(uploadError.message); setBusy(false); return; }
    const { error: recordError } = await supabase.from('funding_application_documents').insert({ application_id: applicationId, user_id: userId, file_name: file.name, storage_path: storagePath, category: categoryForUpload, content_type: file.type, file_size: file.size });
    if (recordError) {
      await supabase.storage.from('funding-application-documents').remove([storagePath]);
      setNotice(recordError.message);
    } else {
      await loadDocuments();
      setNotice('Document uploaded.');
    }
    setBusy(false);
  }

  async function openDocument(document: DocumentRecord, download = false) {
    const { data, error } = await supabase.storage.from('funding-application-documents').createSignedUrl(document.storage_path, 60, download ? { download: document.file_name } : undefined);
    if (error || !data?.signedUrl) { setNotice('Unable to open this document.'); return; }
    if (download) {
      const anchor = window.document.createElement('a'); anchor.href = data.signedUrl; anchor.download = document.file_name; anchor.rel = 'noreferrer'; anchor.click();
    } else {
      window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
    }
  }

  async function deleteDocument(document: DocumentRecord) {
    if (!window.confirm(`Delete ${document.file_name}? This cannot be undone.`)) return;
    setBusy(true); setNotice('');
    const { error: storageError } = await supabase.storage.from('funding-application-documents').remove([document.storage_path]);
    if (storageError) { setNotice('Unable to delete this document.'); setBusy(false); return; }
    const { error } = await supabase.from('funding_application_documents').delete().eq('id', document.id).eq('user_id', userId);
    if (error) setNotice(error.message); else { setDocuments(current => current.filter(item => item.id !== document.id)); setNotice('Document deleted.'); }
    setBusy(false);
  }

  const requirements = project ? getRequirementMatrix(project.industry, project.project_type) : [];
  const chosenRequirement = requirements.find(item => item.id === selectedRequirement);

  return <section className="documents-section">
    <div className="documents-heading"><div><span className="dash-label">SECURE FILES</span><h2>Documents</h2><p>Upload and manage documents associated with this application.</p></div></div>
    <DocumentReadinessPanel applicationId={applicationId} mode="applicant" industry={project?.industry} projectType={project?.project_type} documents={documents} loading={loading || !project}/>
    <div className="document-upload-tools requirement-upload-tools">
      <label className="document-category requirement-select"><span>Document to upload</span><select value={selectedRequirement} onChange={event => { const value = event.target.value; setSelectedRequirement(value); const item = requirements.find(requirement => requirement.id === value); if (item) setCategory(getRequirementBucket(item.group) as Category); }}><option value="additional">Additional / unlisted document</option>{(['required','recommended'] as const).map(kind => <optgroup key={kind} label={kind === 'required' ? 'Required documents' : 'Recommended documents'}>{requirements.filter(item => kind === 'required' ? item.required : item.recommended).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</optgroup>)}</select></label>
      {!chosenRequirement && <label className="document-category"><span>Document category</span><select value={category} onChange={event => setCategory(event.target.value as Category)}>{categories.map(item => <option key={item}>{item}</option>)}</select></label>}
      <button className="button button-navy" onClick={() => inputRef.current?.click()} disabled={busy || !userId || loading || !project}><Upload size={15}/>{busy ? 'Processing…' : 'Upload document'}</button>
      <input ref={inputRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.txt" onChange={uploadDocument} hidden/>
    </div>
    {notice && <p className="document-notice">{notice}</p>}
    {loading ? <div className="documents-empty">Loading documents…</div> : <BusinessRecordTable name="documents" columns={documentColumns} initialSort="uploaded" rows={documents.map(document => ({ key: document.id, values: { file: document.file_name, category: document.category, uploaded: document.uploaded_at, uploader: document.uploaded_by || (document.user_id === userId ? uploadedBy || 'You' : 'Applicant (name unavailable)'), size: (document.file_size / 1024 / 1024).toFixed(2) + ' MB' }, actions: <div className="document-actions"><button type="button" onClick={() => openDocument(document)} aria-label={`View ${document.file_name}`} title="View"><Eye size={15}/></button><button type="button" onClick={() => openDocument(document, true)} aria-label={`Download ${document.file_name}`} title="Download"><Download size={15}/></button><button type="button" onClick={() => deleteDocument(document)} disabled={busy} aria-label={`Delete ${document.file_name}`} title="Delete"><Trash2 size={15}/></button></div> }))}/>}
    <p className="documents-disclaimer">Upload only information appropriate for initial facilitation. Documents are private to your account and are not shared with capital providers unless you separately choose to share them.</p>
  </section>;
}
