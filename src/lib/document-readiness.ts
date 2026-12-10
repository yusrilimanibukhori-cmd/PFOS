export type RequirementGroup = 'Corporate' | 'Financial' | 'Legal' | 'Project' | 'Supporting';
export type DocumentRequirement = { id: string; name: string; group: RequirementGroup; required: boolean; recommended: boolean };
export type UploadedRequirementDocument = { storage_path: string; file_name?: string };

const groups: RequirementGroup[] = ['Corporate', 'Financial', 'Legal', 'Project', 'Supporting'];
const buckets: Record<RequirementGroup, string> = {
  Corporate: 'Corporate Documents', Financial: 'Financial Documents', Legal: 'Legal Documents',
  Project: 'Project Documents', Supporting: 'Supporting Documents',
};
const requirement = (group: RequirementGroup, name: string, recommended = false): DocumentRequirement => ({
  id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), name, group, required: !recommended, recommended,
});
const sharedBaseline: DocumentRequirement[] = [
  ...['Company Profile', 'NIB', 'NPWP', 'Deed of Incorporation', 'Latest Amendment Deed', 'Shareholder Structure', 'Management Structure'].map(name => requirement('Corporate', name)),
  ...['Financial Statements', 'Bank Statements', 'Existing Debt List', 'Tax Compliance Evidence'].map(name => requirement('Financial', name)),
  ...['Major Licenses', 'Land Ownership / Land Use Evidence (if applicable)', 'Material Agreements', 'Litigation Declaration'].map(name => requirement('Legal', name)),
  ...['Executive Summary', 'Project Description', 'Funding Requirement', 'CAPEX Breakdown', 'Use of Funds', 'Project Timeline', 'Expected Funding Structure'].map(name => requirement('Project', name)),
  ...['Management Profile', 'Organizational Structure', 'Key Personnel CV', 'Supporting Photos / Drawings (if applicable)'].map(name => requirement('Supporting', name)),
];
const coalMining: DocumentRequirement[] = [
  ...['Company Profile', 'NIB', 'NPWP', 'Deed of Incorporation', 'Latest Amendment Deed', 'Ministry Approval', 'Shareholder Structure', 'Management Structure'].map(name => requirement('Corporate', name)),
  ...['Financial Statements', 'Bank Statements', 'Existing Debt List'].map(name => requirement('Financial', name)),
  ...['Audited Financial Statements', 'Cash Flow Projection'].map(name => requirement('Financial', name, true)),
  ...['IUP', 'RKAB', 'Environmental Approval', 'Land Use Evidence'].map(name => requirement('Legal', name)),
  ...['Executive Summary', 'Production Plan', 'CAPEX Breakdown', 'Funding Requirement'].map(name => requirement('Project', name)),
  ...['Feasibility Study', 'Resource Report'].map(name => requirement('Project', name, true)),
  requirement('Supporting', 'Management Profile'),
];

export const projectTypesByIndustry: Record<string, string[]> = {
  Mining: ['Coal Mining', 'Nickel Mining', 'Gold Mining', 'Bauxite Mining', 'Copper Mining', 'Smelter', 'Mining Services', 'Other'],
  Energy: ['Solar', 'Hydro', 'Biomass', 'LNG', 'Power Plant', 'Transmission', 'Other'],
  Infrastructure: ['Toll Road', 'Port', 'Airport', 'Railway', 'Industrial Estate', 'Water Utility', 'Other'],
  Other: ['Custom Project Type'],
};
export const industries = Object.keys(projectTypesByIndustry);

export function getRequirementMatrix(industry: string, projectType: string): DocumentRequirement[] {
  return normalizeIndustry(industry) === 'Mining' && projectType.trim().toLowerCase() === 'coal mining' ? coalMining : sharedBaseline;
}

export function getRequirementBucket(group: RequirementGroup) { return buckets[group]; }
export function getRequirementGroups() { return groups; }
export function getRequirementIdFromPath(path: string) { return path.split('/')[2] ?? ''; }

export function calculateReadiness(requirements: DocumentRequirement[], documents: UploadedRequirementDocument[]) {
  const uploadedIds = new Set(documents.map(document => getRequirementIdFromPath(document.storage_path)));
  const required = requirements.filter(item => item.required);
  const uploadedRequired = required.filter(item => uploadedIds.has(item.id));
  const missing = required.filter(item => !uploadedIds.has(item.id));
  const categoryScores = groups.map(group => {
    const categoryRequired = required.filter(item => item.group === group);
    const categoryUploaded = categoryRequired.filter(item => uploadedIds.has(item.id));
    return { group, uploaded: categoryUploaded.length, required: categoryRequired.length, score: categoryRequired.length ? Math.round(categoryUploaded.length / categoryRequired.length * 100) : 100 };
  });
  const score = categoryScores.length ? Math.round(categoryScores.reduce((total, item) => total + item.score, 0) / categoryScores.length) : 100;
  return {
    requiredCount: required.length,
    uploadedCount: uploadedRequired.length,
    missingCount: missing.length,
    completeness: required.length ? Math.round(uploadedRequired.length / required.length * 100) : 100,
    score,
    status: score >= 90 ? 'Ready for Executive Review' : score >= 70 ? 'Conditionally Ready' : 'Incomplete',
    categoryScores,
    missing,
    uploadedIds,
  };
}

export function normalizeIndustry(value: string) {
  const normalized = value.trim().toLowerCase();
  if (normalized.includes('min')) return 'Mining';
  if (normalized.includes('energy') || normalized.includes('power') || normalized.includes('renewable')) return 'Energy';
  if (normalized.includes('infrastructure') || normalized.includes('transport') || normalized.includes('utility')) return 'Infrastructure';
  return industries.find(item => item.toLowerCase() === normalized) ?? 'Other';
}

export function normalizeProjectType(industry: string, value: string) {
  const types = projectTypesByIndustry[industry] ?? projectTypesByIndustry.Other;
  const found = types.find(item => item.toLowerCase() === value.trim().toLowerCase());
  return found ?? (industry === 'Other' ? value.trim() || 'Custom Project Type' : 'Other');
}

export function requirementSlug(name: string) { return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
