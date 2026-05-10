import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="video.title" descriptionKey="video.description" endpoint="/api/domain/videoSessions" createResource="videoSessions" createExample={{'hostId': '00000000-0000-0000-0000-000000000000', 'title': 'Session title', 'scheduledAt': '2026-05-10T12:00:00.000Z'}} />;
}
