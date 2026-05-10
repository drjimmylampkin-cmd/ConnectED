import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="profile.title" descriptionKey="profile.description" endpoint="/api/auth/me" />;
}
