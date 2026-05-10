import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="parent.title" descriptionKey="parent.description" endpoint="/api/dashboard/parent" />;
}
