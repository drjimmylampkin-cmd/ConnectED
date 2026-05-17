import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return (
    <ApiResourcePage
      titleKey="district.title"
      descriptionKey="district.description"
      endpoint="/api/dashboard/district"
      collectionPath="schools"
    />
  );
}
