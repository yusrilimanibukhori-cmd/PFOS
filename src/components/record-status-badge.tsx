import { Badge } from '@/components/ui/badge';

export const recordStatusLabel = (value: string) => value.replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase());

const colors: Record<string, string> = {
  draft: 'border-slate-200 bg-slate-50 text-slate-800',
  submitted: 'border-blue-200 bg-blue-50 text-blue-800',
  preliminary_review: 'border-sky-200 bg-sky-50 text-sky-800',
  document_verification: 'border-cyan-200 bg-cyan-50 text-cyan-800',
  readiness_assessment: 'border-teal-200 bg-teal-50 text-teal-800',
  management_review: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  meeting_scheduled: 'border-violet-200 bg-violet-50 text-violet-800',
  due_diligence: 'border-purple-200 bg-purple-50 text-purple-800',
  funding_consideration: 'border-fuchsia-200 bg-fuchsia-50 text-fuchsia-800',
  approved: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  rejected: 'border-red-200 bg-red-50 text-red-800',
  on_hold: 'border-amber-200 bg-amber-50 text-amber-900',
  under_review: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  additional_information: 'border-amber-200 bg-amber-50 text-amber-900',
  closed: 'border-slate-200 bg-slate-50 text-slate-800',
  scheduled: 'border-violet-200 bg-violet-50 text-violet-800',
  cancelled: 'border-red-200 bg-red-50 text-red-800',
  registered: 'border-blue-200 bg-blue-50 text-blue-800',
  company_linked: 'border-cyan-200 bg-cyan-50 text-cyan-800',
  project_introduced: 'border-teal-200 bg-teal-50 text-teal-800',
  application_submitted: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  unread: 'border-amber-200 bg-amber-50 text-amber-900',
  read: 'border-slate-200 bg-slate-50 text-slate-800',
};

export function RecordStatusBadge({ status }: { status: string }) {
  return <Badge variant="outline" className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium ${colors[status] ?? colors.draft}`}>{recordStatusLabel(status)}</Badge>;
}
