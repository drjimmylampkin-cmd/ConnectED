import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="integrity.title" descriptionKey="integrity.description" endpoint="/api/domain/aiDetectionReports" />;
}
