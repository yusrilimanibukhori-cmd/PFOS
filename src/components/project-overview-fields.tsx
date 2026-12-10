'use client';

import { useState } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import { industries, normalizeIndustry, normalizeProjectType, projectTypesByIndustry } from '@/lib/document-readiness';

export type ProjectOverviewValues = { project_name: string; project_type: string; country: string; industry: string; funding_requirement: string; project_description: string };
export const emptyProjectOverview: ProjectOverviewValues = { project_name: '', project_type: '', country: '', industry: '', funding_requirement: '', project_description: '' };

const fields: { name: Exclude<keyof ProjectOverviewValues, 'project_description' | 'project_type' | 'industry'>; label: string; placeholder: string }[] = [
  { name: 'project_name', label: 'Project Name', placeholder: 'Project or opportunity name' },
  { name: 'country', label: 'Country', placeholder: 'Project location country' },
  { name: 'funding_requirement', label: 'Funding Requirement', placeholder: 'Amount and currency (indicative)' },
];

type ProjectName = Exclude<keyof ProjectOverviewValues, 'project_description'>;
type ProjectTypeFieldProps = {
  register?: (name: keyof ProjectOverviewValues) => UseFormRegisterReturn;
  watch?: (name: keyof ProjectOverviewValues) => string;
  setValue?: (name: keyof ProjectOverviewValues, value: string) => void;
};

export function ProjectOverviewFields({ register, showStatus = true, watch, setValue }: ProjectTypeFieldProps & { showStatus?: boolean }) {
  const [localIndustry, setLocalIndustry] = useState('');
  const [localProjectType, setLocalProjectType] = useState('');
  const [customType, setCustomType] = useState('');
  const rawIndustry = watch?.('industry') || localIndustry;
  const industry = rawIndustry ? normalizeIndustry(rawIndustry) : '';
  const rawType = watch?.('project_type') || localProjectType;
  const options = industry ? projectTypesByIndustry[industry] : [];
  const projectType = industry ? normalizeProjectType(industry, rawType) : rawType;
  const isCustomType = industry === 'Other' || projectType === 'Other' || (rawType !== '' && !options.includes(rawType));
  const customValue = isCustomType && rawType && !options.includes(rawType) ? rawType : customType;
  const registerIndustry = register?.('industry');
  const registerType = register?.('project_type');

  function setIndustryValue(value: string) {
    setLocalIndustry(value);
    setLocalProjectType('');
    setCustomType('');
    setValue?.('industry', value);
    setValue?.('project_type', '');
  }

  function setTypeValue(value: string) {
    const custom = value === 'Other' || value === 'Custom Project Type';
    setLocalProjectType(custom ? '' : value);
    setCustomType('');
    setValue?.('project_type', custom ? '' : value);
  }

  function setCustomValue(value: string) {
    setCustomType(value);
    setLocalProjectType(value);
    setValue?.('project_type', value);
  }

  return <>
    {fields.slice(0, 1).map(field => <label key={field.name} className="company-field">{field.label}<input {...(register ? register(field.name) : { name: field.name })} required placeholder={field.placeholder}/></label>)}
    <label className="company-field">Industry<select required name={registerIndustry?.name ?? 'industry'} ref={registerIndustry?.ref} onBlur={registerIndustry?.onBlur} onChange={event => { registerIndustry?.onChange(event); setIndustryValue(event.target.value); }} value={industry}><option value="" disabled>Select an industry</option>{industries.map(value => <option key={value}>{value}</option>)}</select></label>
    <label className="company-field">Project Type<select required name="project_type_choice" value={isCustomType ? (industry === 'Other' ? 'Custom Project Type' : 'Other') : projectType} disabled={!industry} onChange={event => setTypeValue(event.target.value)}><option value="" disabled>Select a project type</option>{options.map(value => <option key={value}>{value}</option>)}</select></label>
    {isCustomType && <label className="company-field">{industry === 'Other' ? 'Custom Project Type' : 'Other Project Type'}<input required maxLength={200} value={customValue} onChange={event => setCustomValue(event.target.value)} placeholder="Enter project type"/></label>}
    {registerType ? <input type="hidden" {...registerType} value={rawType || customType}/> : <input type="hidden" name="project_type" value={rawType || customType}/>}
    {fields.slice(1).map(field => <label key={field.name} className="company-field">{field.label}<input {...(register ? register(field.name) : { name: field.name })} required placeholder={field.placeholder}/></label>)}
    {showStatus && <label className="company-field">Project Status<select name="project_status" defaultValue="draft"><option value="draft">Draft</option><option value="submitted">Submitted</option><option value="under_review">Under review</option><option value="additional_information">Additional information</option><option value="closed">Closed</option></select></label>}
    <label className="company-field wide">Project Description<textarea {...(register ? register('project_description') : { name: 'project_description' })} required rows={5} placeholder="Outline the project scope, current stage and intended use of funds"/></label>
  </>;
}

export type { ProjectName };
