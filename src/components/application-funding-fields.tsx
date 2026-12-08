import type { UseFormRegisterReturn } from 'react-hook-form';
import { applicationFundingFields, type ApplicationFundingValues } from '@/lib/application-funding';

export function ApplicationFundingFields({ register }: { register: (name: keyof ApplicationFundingValues) => UseFormRegisterReturn }) {
  return <fieldset className="min-w-0">
    <legend className="mb-3 text-base font-semibold text-[var(--navy)]">Funding details <span className="text-xs font-normal text-[var(--muted)]">(optional)</span></legend>
    <div className="company-form-grid">
      {applicationFundingFields.map(field => <label key={field.name} className={field.name === 'use_of_funds' ? 'col-span-full' : undefined}>{field.label}
        {field.name === 'use_of_funds' ? <textarea rows={3} maxLength={field.maxLength} {...register(field.name)}/>
          : field.name === 'expected_tenor_months' ? <input type="number" min={1} max={2147483647} step={1} {...register(field.name)}/>
          : <input maxLength={field.maxLength} {...register(field.name)}/>}
      </label>)}
    </div>
  </fieldset>;
}
