import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="tutor.title" descriptionKey="tutor.description" endpoint="/api/domain/aiConversations?mode=tutor" />;
}
