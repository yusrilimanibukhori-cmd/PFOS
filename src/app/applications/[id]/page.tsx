import { FundingApplicationDetail } from '@/components/funding-application-detail';

export const metadata = { title: 'Funding Application | PFOS' };

export default async function FundingApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <FundingApplicationDetail applicationId={id} />;
}
