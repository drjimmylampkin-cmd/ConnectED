import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="notifications.title" descriptionKey="notifications.description" endpoint="/api/domain/notifications" />;
}
