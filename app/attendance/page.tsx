import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="attendance.title" descriptionKey="attendance.description" endpoint="/api/domain/attendanceRecords" createResource="attendanceRecords" createExample={{'studentId': '00000000-0000-0000-0000-000000000000', 'courseId': '00000000-0000-0000-0000-000000000000', 'date': '2026-05-10', 'status': 'PRESENT'}} />;
}
