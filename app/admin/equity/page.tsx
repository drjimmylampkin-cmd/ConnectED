import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return (
    <ApiResourcePage
      titleKey="equity.title"
      descriptionKey="equity.description"
      endpoint="/api/dashboard/equity"
      collectionPath="cohorts"
    />
  );
}
