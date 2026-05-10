import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="admin.title" descriptionKey="admin.description" endpoint="/api/admin/analytics" />;
}
