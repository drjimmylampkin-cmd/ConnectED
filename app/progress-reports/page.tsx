import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="progress.title" descriptionKey="progress.description" endpoint="/api/domain/metricsSnapshots" />;
}
