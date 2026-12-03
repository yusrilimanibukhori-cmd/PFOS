export const demoGroups = ['companies', 'projects', 'capital_introducers', 'applications', 'documents', 'meetings', 'notifications', 'audit_logs'] as const;
export type DemoGroup = typeof demoGroups[number];
export type DemoRecord = { entity_type: DemoGroup; record_data: Record<string, string> };
export const demoCounts = [5, 5, 5, 15, 20, 10, 20, 20];

export function createDemoPreview(): DemoRecord[] {
  const records: DemoRecord[] = [];
  function add(entity_type: DemoGroup, record_data: Record<string, string>) {
    records.push({ entity_type, record_data: { marker: 'DEMO DATA', ...record_data } });
  }
  const companies = [
    ['PT Nusantara Mining Services', 'Mining Services', 'Budi Santoso', 'budi@demo-pfos.local'],
    ['PT Kalimantan Energy Resources', 'Coal Mining', 'Andi Prasetyo', 'andi@demo-pfos.local'],
    ['PT Indonesia Infrastructure Development', 'Infrastructure', 'Rizky Hidayat', 'rizky@demo-pfos.local'],
    ['PT Strategic Coal Logistics', 'Logistics', 'Muhammad Firdaus', 'firdaus@demo-pfos.local'],
    ['PT Archipelago Industrial Estate', 'Industrial Development', 'Agus Setiawan', 'agus@demo-pfos.local'],
  ];
  const projects = [
    ['Coal Hauling Expansion Project', 'USD 15,000,000', 'Expansion of coal hauling roads and fleet capacity in East Kalimantan.'],
    ['Mining Support Facility Development', 'USD 12,500,000', 'Development of maintenance workshops and mining support facilities in Balikpapan.'],
    ['Industrial Estate Phase I', 'USD 85,000,000', 'First-phase industrial estate utilities and tenant facilities in West Java.'],
    ['Renewable Energy Development', 'USD 50,000,000', 'Solar generation and battery storage development in East Nusa Tenggara.'],
    ['Port Expansion Program', 'USD 120,000,000', 'Expansion of bulk cargo handling and port logistics capacity in South Sulawesi.'],
  ];
  const introducers = [['Michael Tan', 'Singapore'], ['Richard Lim', 'Malaysia'], ['David Chandra', 'Indonesia'], ['Samuel Ong', 'Hong Kong'], ['Jonathan Lee', 'Indonesia']];
  companies.forEach(([company_name, industry, contact, email], index) => add('companies', { record_key: `C${index + 1}`, company_name, country: 'Indonesia', industry, contact, email }));
  projects.forEach(([project_name, funding_requirement, description], index) => add('projects', { record_key: `P${index + 1}`, project_name, country: 'Indonesia', funding_requirement, description }));
  introducers.forEach(([name, country], index) => add('capital_introducers', { record_key: `I${index + 1}`, name, country }));
  const statuses = ['submitted', 'preliminary_review', 'document_verification', 'readiness_assessment', 'management_review', 'meeting_scheduled', 'due_diligence', 'funding_consideration', 'approved', 'rejected', 'on_hold'];
  const pick = (length: number) => Math.floor(Math.random() * length);
  const shuffledStatuses = [...statuses].sort(() => Math.random() - 0.5);
  const created_at = new Date().toISOString();
  for (let index = 0; index < 15; index++) {
    const c = pick(5), p = pick(5), i = pick(5);
    add('applications', { record_key: `A${index + 1}`, application_number: `DEMO DATA / PFOS-${String(index + 1).padStart(3, '0')}`, company_key: `C${c + 1}`, company: companies[c][0], project_key: `P${p + 1}`, project: projects[p][0], introducer_key: `I${i + 1}`, capital_introducer: introducers[i][0], status: shuffledStatuses[index] ?? statuses[pick(statuses.length)], created_at });
  }
  const documentNames = ['Company Profile.pdf', 'Financial Statement 2025.pdf', 'Project Proposal.pdf', 'Feasibility Study.pdf', 'NDA Signed.pdf'];
  for (let index = 0; index < 20; index++) add('documents', { record_key: `D${index + 1}`, application_key: `A${pick(15) + 1}`, file_name: documentNames[index % 5], content_type: 'application/pdf', sample_type: 'Metadata only — no uploaded file', created_at });
  for (let index = 0; index < 10; index++) add('meetings', { record_key: `M${index + 1}`, application_key: `A${pick(15) + 1}`, scheduled_at: new Date(Date.now() + (index + 1) * 86400000).toISOString(), duration_minutes: '60', meeting_type: index % 2 ? 'virtual' : 'in_person', location: index % 2 ? 'Demo virtual meeting — no live link' : 'Jakarta — KCCSPI demo meeting room', agenda: 'DEMO DATA — Project readiness and funding documentation review', status: 'scheduled' });
  for (let index = 0; index < 20; index++) add('notifications', { record_key: `N${index + 1}`, application_key: `A${pick(15) + 1}`, title: `DEMO DATA — ${index % 2 ? 'Meeting reminder' : 'Application status update'}`, message: 'DEMO DATA — Please review the latest project readiness update.', read_status: index % 3 ? 'unread' : 'read', created_at });
  for (let index = 0; index < 20; index++) add('audit_logs', { record_key: `L${index + 1}`, application_key: `A${pick(15) + 1}`, actor: 'DEMO DATA — PFOS administrator', action: ['application_submitted', 'document_reviewed', 'meeting_scheduled', 'status_changed'][index % 4], summary: 'DEMO DATA — Sample workflow activity for demonstration only.', created_at });
  return records;
}
