import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="calendar.title" descriptionKey="calendar.description" endpoint="/api/domain/assignments?sortBy=dueAt&sortDir=asc" />;
}
