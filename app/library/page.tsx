import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="library.title" descriptionKey="library.description" endpoint="/api/domain/libraryResources" createResource="libraryResources" createExample={{'addedBy': '00000000-0000-0000-0000-000000000000', 'title': 'Resource title', 'type': 'OTHER'}} />;
}
