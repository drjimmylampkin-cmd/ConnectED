import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="student.title" descriptionKey="student.description" endpoint="/api/dashboard/student" />;
}
