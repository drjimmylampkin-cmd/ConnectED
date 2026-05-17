import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return (
    <ApiResourcePage
      titleKey="mtss.title"
      descriptionKey="mtss.description"
      endpoint="/api/dashboard/mtss"
      collectionPath="dueForReview"
      createResource="mtssInterventions"
      createExample={{ studentId: '00000000-0000-0000-0000-000000000000', tier: 2, domain: 'academic', goal: 'Improve Algebra fluency by 15%', strategy: 'Daily 20-min targeted practice + weekly check-in', frequency: 'daily', startDate: new Date().toISOString().slice(0, 10) }}
      mutateRoles={['counselor', 'teacher', 'school_admin', 'super_admin']}
    />
  );
}
