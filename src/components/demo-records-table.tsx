import type { DemoGroup, DemoRecord } from '@/lib/demo-data';
import { DemoApplicationsTable } from '@/components/demo-applications-table';
import { BusinessRecordTable, type BusinessColumn, type BusinessRow } from '@/components/business-record-table';
import { companyColumns, documentColumns, projectColumns } from '@/lib/business-records';
import { recordStatusLabel } from '@/components/record-status-badge';

export function DemoRecordsTable({ records, group }: { records: DemoRecord[]; group: DemoGroup }) {
  if (group === 'applications') return <DemoApplicationsTable records={records}/>;
  const lookup = new Map(records.map(row => [row.record_data.record_key, row.record_data]));
  const relationships: Record<string, { column: string; field: string }> = {
    application_key: { column: 'application_number', field: 'application_number' },
    company_key: { column: 'company_name', field: 'company_name' },
    project_key: { column: 'project_name', field: 'project_name' },
    introducer_key: { column: 'capital_introducer_name', field: 'name' },
  };
  const source = records.filter(record => record.entity_type === group);
  let rows: BusinessRow[];
  let columns: BusinessColumn[];
  if (group === 'companies') {
    columns = [...companyColumns, { key: 'email', label: 'Contact Email' }, { key: 'marker', label: 'Data Type' }];
    rows = source.map(({ record_data: data }) => ({ key: data.record_key, values: { company: data.company_name, industry: data.industry, country: data.country, contact: data.contact_person ?? data.contact, email: data.email, marker: data.marker } }));
  } else if (group === 'projects') {
    columns = [...projectColumns, { key: 'description', label: 'Description' }, { key: 'marker', label: 'Data Type' }];
    rows = source.map(({ record_data: data }) => {
      const associated = records.filter(row => row.entity_type === 'applications' && row.record_data.project_key === data.record_key);
      const companies = associated.map(row => lookup.get(row.record_data.company_key)).filter(company => !!company);
      return { key: data.record_key, values: { project: data.project_name, company: [...new Set(companies.map(company => company.company_name))].join(', ') || null, industry: [...new Set(companies.map(company => company.industry))].join(', ') || null, country: data.country, funding: data.funding_requirement, status: data.status ?? null, description: data.description, marker: data.marker } };
    });
  } else if (group === 'documents') {
    columns = [...documentColumns, { key: 'application', label: 'Application Number', filter: true }, { key: 'created', label: 'Record Created', kind: 'date' }, { key: 'sample', label: 'Document Type' }, { key: 'marker', label: 'Data Type' }];
    rows = source.map(({ record_data: data }) => ({ key: data.record_key, values: { file: data.file_name, category: data.category, uploaded: data.uploaded_at, uploader: data.uploaded_by, application: lookup.get(data.application_key)?.application_number, created: data.created_at, sample: data.sample_type, marker: data.marker } }));
  } else {
    rows = source.map(record => {
      const values: Record<string, string> = {};
      for (const [column, value] of Object.entries(record.record_data)) {
        if (column === 'record_key' || column === 'id' || column.endsWith('_id')) continue;
        const relationship = relationships[column];
        if (relationship) values[relationship.column] = lookup.get(value)?.[relationship.field] ?? 'Not available';
        else if (!column.endsWith('_key')) values[column] = column === 'action' || column === 'meeting_type' ? recordStatusLabel(value) : value;
      }
      return { key: record.record_data.record_key, values };
    });
    columns = Array.from(new Set(rows.flatMap(row => Object.keys(row.values)))).map(key => ({ key, label: key === 'marker' ? 'Data Type' : recordStatusLabel(key), kind: key === 'status' || key === 'read_status' ? 'status' : key.endsWith('_at') ? 'date' : undefined, filter: ['status', 'read_status', 'country', 'meeting_type', 'application_number'].includes(key) }));
  }
  return <section className="mb-6 space-y-3"><div className="flex items-center justify-between gap-3"><h3 className="font-semibold text-[var(--navy)]">{recordStatusLabel(group)} <span className="ml-2 text-xs font-normal text-[var(--muted)]">{rows.length} records</span></h3><span className="rounded-full bg-amber-100 px-3 py-1 text-[10px] font-semibold text-amber-900">DEMO DATA</span></div><BusinessRecordTable rows={rows} columns={columns} name={recordStatusLabel(group).toLowerCase()} />{group === 'projects' && <p className="text-xs leading-relaxed text-[var(--muted)]">Companies and industries show associations from the sample applications. Project templates do not store a project status; no status is invented.</p>}{group === 'documents' && <p className="text-xs leading-relaxed text-[var(--muted)]">Sample documents are metadata only. Category, upload date, and uploader are shown only when recorded. Record Created is not an upload date.</p>}</section>;
}
