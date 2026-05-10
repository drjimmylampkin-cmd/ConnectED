import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="writing.title" descriptionKey="writing.description" endpoint="/api/domain/writingDocuments" createResource="writingDocuments" createExample={{'userId': '00000000-0000-0000-0000-000000000000', 'title': 'Draft title', 'body': 'Draft text'}} />;
}
