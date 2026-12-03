'use client';

import type { UseFormRegisterReturn } from 'react-hook-form';

export type ProjectOverviewValues = { project_name: string; project_type: string; country: string; industry: string; funding_requirement: string; project_description: string };
export const emptyProjectOverview: ProjectOverviewValues = { project_name: '', project_type: '', country: '', industry: '', funding_requirement: '', project_description: '' };

const fields: { name: Exclude<keyof ProjectOverviewValues, 'project_description'>; label: string; placeholder: string }[] = [
  { name: 'project_name', label: 'Project Name', placeholder: 'Project or opportunity name' },
  { name: 'project_type', label: 'Project Type', placeholder: 'e.g. Greenfield, expansion, acquisition' },
  { name: 'country', label: 'Country', placeholder: 'Project location country' },
  { name: 'industry', label: 'Industry', placeholder: 'e.g. Energy, infrastructure' },
  { name: 'funding_requirement', label: 'Funding Requirement', placeholder: 'Amount and currency (indicative)' },
];

export function ProjectOverviewFields({ register, showStatus = true }: { register?: (name: keyof ProjectOverviewValues) => UseFormRegisterReturn; showStatus?: boolean }) {
  return <>
    {fields.map(field => <label key={field.name} className="company-field">{field.label}<input {...(register ? register(field.name) : { name: field.name })} required placeholder={field.placeholder}/></label>)}
    {showStatus && <label className="company-field">Project Status<select name="project_status" defaultValue="draft"><option value="draft">Draft</option><option value="submitted">Submitted</option><option value="under_review">Under review</option><option value="additional_information">Additional information</option><option value="closed">Closed</option></select></label>}
    <label className="company-field wide">Project Description<textarea {...(register ? register('project_description') : { name: 'project_description' })} required rows={5} placeholder="Outline the project scope, current stage and intended use of funds"/></label>
  </>;
}
