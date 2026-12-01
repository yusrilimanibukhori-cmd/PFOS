import { ReviewQueue } from '@/components/review-workspace';

export const metadata = { title: 'Pending Reviews | PFOS' };

export default function PendingReviewsPage() {
  return <ReviewQueue pendingOnly />;
}
