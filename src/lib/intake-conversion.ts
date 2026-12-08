import { z } from 'zod';
import { applicationFundingSchema } from '@/lib/application-funding';

export type ContactIntake = { id: string; name: string; email: string; organization: string | null; phone: string | null; message: string; submitted_at: string };
export type ProjectIntake = { id: string; user_id: string; project_name: string; sector: string; location: string; funding_amount: string; project_summary: string; status: string; created_at: string };
export type IntakeSource = { type: 'contact'; record: ContactIntake } | { type: 'project'; record: ProjectIntake };
export type IntakeContext = {
  owner_id: string | null; owner_email?: string | null; owner_name?: string | null;
  company?: { id: string; company_name: string; country: string; industry: string; contact_person: string } | null;
  application_id: string | null; application_number?: string; can_open?: boolean;
};

const required = z.string().trim().min(1, 'Complete all required fields.');
export const intakeConversionSchema = z.object({
  company: z.object({
    company_name: required, country: required, industry: required, website: z.string().trim().refine(value => !value || /^https?:\/\//i.test(value), 'Website must start with http:// or https://.'),
    company_description: required, legal_entity_type: required, contact_person: required, position: required,
    email: z.string().trim().email('Enter a valid company email.'), phone_number: required,
  }).optional(),
  project: z.object({ project_name: required, project_type: required, country: required, industry: required, funding_requirement: required, project_description: required }),
  funding: applicationFundingSchema,
});
export type IntakeConversionValues = z.infer<typeof intakeConversionSchema>;
