'use client';

import { useEffect, useState } from 'react';
import { BusinessRecordTable, type BusinessRow } from '@/components/business-record-table';
import { documentColumns } from '@/lib/business-records';
import { supabase } from '@/integrations/supabase/client';
import { useAccountActivation } from '@/components/account-activation-gate';

type DocumentMetadata = { id: string; file_name: string; category: string; uploaded_by: string | null; uploaded_at: string };
const columns = [
  { ...documentColumns[0], label: 'Document Name' },
  documentColumns[1],
  documentColumns[3],
  documentColumns[2],
];

export function IntroducerDocumentRegister() {
  const { status } = useAccountActivation();
  const [rows, setRows] = useState<BusinessRow[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setRows(null);
    setFailed(false);
    if (status !== 'active') return;

    async function load() {
      const records: BusinessRow[] = [];
      const pageSize = 500;
      for (let offset = 0; active; offset += pageSize) {
        const { data, error } = await supabase.rpc('list_introducer_documents')
          .order('uploaded_at', { ascending: false }).order('id').range(offset, offset + pageSize - 1);
        if (!active) return;
        if (error) { setFailed(true); return; }
        const documents = data as DocumentMetadata[];
        records.push(...documents.map(document => ({ key: document.id, values: {
          file: document.file_name, category: document.category, uploader: document.uploaded_by, uploaded: document.uploaded_at,
        } })));
        if (documents.length < pageSize) { setRows(records); return; }
      }
    }
    void load();
    return () => { active = false; };
  }, [status]);

  if (status !== 'active') return null;
  return <section className="introducer-panel">
    <div className="introducer-panel-head"><div><span className="dash-label">VIEW-ONLY APPLICANT RECORDS</span><h2>Document register</h2></div></div>
    {failed ? <div className="introducer-empty" role="alert">Unable to load documents. Refresh the page to try again.</div>
      : !rows ? <div className="introducer-empty" role="status">Loading documents…</div>
      : <BusinessRecordTable rows={rows} columns={columns} name="documents" initialSort="uploaded" emptyMessage="No documents have been uploaded for your introduced companies."/>}
  </section>;
}
