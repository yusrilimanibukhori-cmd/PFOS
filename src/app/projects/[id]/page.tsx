import { ProjectDetail } from '@/components/project-detail';

export const metadata = { title: 'Project Details | PFOS' };

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProjectDetail projectId={id} />;
}
