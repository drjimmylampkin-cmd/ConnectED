import { ApiResourcePage } from '@/components/app/ApiResourcePage';

export default function Page() {
  return <ApiResourcePage titleKey="live.title" descriptionKey="live.description" endpoint="/api/domain/videoSessions?status=LIVE" />;
}
