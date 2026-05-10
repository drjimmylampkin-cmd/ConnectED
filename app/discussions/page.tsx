import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="discussions.title" descriptionKey="discussions.description" endpoint="/api/domain/discussionThreads" createResource="discussionThreads" createExample={{'title': 'Discussion title', 'body': 'Discussion prompt', 'authorId': '00000000-0000-0000-0000-000000000000'}} />;
}
