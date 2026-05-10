import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="gradebook.title" descriptionKey="gradebook.description" endpoint="/api/domain/grades" createResource="grades" createExample={{'courseId': '00000000-0000-0000-0000-000000000000', 'studentId': '00000000-0000-0000-0000-000000000000', 'score': 0, 'pointsPossible': 100}} />;
}
