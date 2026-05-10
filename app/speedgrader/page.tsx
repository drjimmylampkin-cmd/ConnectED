import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="speedgrader.title" descriptionKey="speedgrader.description" endpoint="/api/domain/submissions?status=SUBMITTED" />;
}
