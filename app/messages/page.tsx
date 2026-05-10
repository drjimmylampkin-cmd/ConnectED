import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="messages.title" descriptionKey="messages.description" endpoint="/api/domain/messageThreads" createResource="messageThreads" createExample={{'subject': 'Message subject', 'participants': []}} />;
}
