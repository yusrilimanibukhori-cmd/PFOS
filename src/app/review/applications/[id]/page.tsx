import { ReviewApplication } from '@/components/review-workspace';

export const metadata = { title: 'Application Review | PFOS' };

export default async function ApplicationReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ReviewApplication applicationId={id} />;
}
