import { ContactLeadsPage } from '@/components/contact-leads';
import './leads.css';

export const metadata = { title: 'Contact Leads | PFOS' };

export default async function ContactLeadsRoute({ searchParams }: { searchParams: Promise<{ tab?: string | string[] }> }) {
  const { tab } = await searchParams;
  return <ContactLeadsPage initialTab={tab === 'projects' ? 'projects' : 'contacts'}/>;
}
