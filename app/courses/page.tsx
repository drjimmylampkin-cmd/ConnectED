import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="courses.title" descriptionKey="courses.description" endpoint="/api/domain/courses" createResource="courses" createExample={{'code': 'COURSE-101', 'title': 'Course title', 'subject': 'Subject'}} />;
}
