import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="counselor.title" descriptionKey="counselor.description" endpoint="/api/domain/riskScores" />;
}
