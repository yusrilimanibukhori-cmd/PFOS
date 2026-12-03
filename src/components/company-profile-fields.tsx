'use client';

export type CompanyProfileValues = {
  company_name: string; country: string; industry: string; website: string; company_description: string;
  legal_entity_type: string; contact_person: string; position: string; email: string; phone_number: string;
};

export const emptyCompanyProfile: CompanyProfileValues = { company_name: '', country: '', industry: '', website: '', company_description: '', legal_entity_type: '', contact_person: '', position: '', email: '', phone_number: '' };

const fields: { name: keyof CompanyProfileValues; label: string; placeholder: string; required?: boolean; type?: string; wide?: boolean }[] = [
  { name: 'company_name', label: 'Company Name', placeholder: 'Registered or operating name', required: true },
  { name: 'country', label: 'Country', placeholder: 'Country of registration or operation', required: true },
  { name: 'industry', label: 'Industry', placeholder: 'e.g. Renewable energy, infrastructure', required: true },
  { name: 'website', label: 'Website', placeholder: 'https://example.com', type: 'url' },
  { name: 'legal_entity_type', label: 'Legal Entity Type', placeholder: 'e.g. Limited liability company', required: true },
  { name: 'contact_person', label: 'Contact Person', placeholder: 'Full name', required: true },
  { name: 'position', label: 'Position', placeholder: 'Role or title', required: true },
  { name: 'email', label: 'Email', placeholder: 'name@company.com', required: true, type: 'email' },
  { name: 'phone_number', label: 'Phone Number', placeholder: 'Include country code', required: true, type: 'tel' },
  { name: 'company_description', label: 'Company Description', placeholder: 'Briefly describe the organisation and its activities', required: true, wide: true },
];

export function CompanyProfileFields({ values, onChange }: { values: CompanyProfileValues; onChange: (name: keyof CompanyProfileValues, value: string) => void }) {
  return <>{fields.map(field => <label className={field.wide ? 'company-field wide' : 'company-field'} key={field.name}>{field.label}<input type={field.type ?? 'text'} required={field.required} value={values[field.name]} onChange={event => onChange(field.name, event.target.value)} placeholder={field.placeholder}/></label>)}</>;
}
