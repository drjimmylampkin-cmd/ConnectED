import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default async function CourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ApiResourcePage titleKey="courseDetail.title" descriptionKey="courseDetail.description" endpoint={`/api/domain/courses/${id}`} />;
}
