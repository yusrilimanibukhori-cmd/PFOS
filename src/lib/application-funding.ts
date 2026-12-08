import { z } from 'zod';

export const applicationFundingFields = [
  { name: 'funding_purpose', label: 'Funding Purpose', maxLength: 200 },
  { name: 'expected_tenor_months', label: 'Expected Tenor (months)' },
  { name: 'use_of_funds', label: 'Use of Funds', maxLength: 4000 },
] as const;

export const applicationFundingSchema = z.object({
  funding_purpose: z.string().trim().max(200, 'Funding purpose must be 200 characters or fewer.'),
  expected_tenor_months: z.string().trim().refine(value => !value || (/^[0-9]+$/.test(value) && Number(value) > 0 && Number(value) <= 2147483647), 'Enter the expected tenor as a positive whole number of months.'),
  use_of_funds: z.string().trim().max(4000, 'Use of funds must be 4,000 characters or fewer.'),
});

export type ApplicationFundingValues = z.infer<typeof applicationFundingSchema>;

export const emptyApplicationFunding: ApplicationFundingValues = {
  funding_purpose: '',
  expected_tenor_months: '',
  use_of_funds: '',
};
