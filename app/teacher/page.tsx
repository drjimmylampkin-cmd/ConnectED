import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="teacher.title" descriptionKey="teacher.description" endpoint="/api/dashboard/teacher" />;
}
