import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="accessibility.title" descriptionKey="accessibility.description" endpoint="/api/auth/me" />;
}
