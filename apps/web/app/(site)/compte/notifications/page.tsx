import { NotificationsList } from '@/components/NotificationsList';
import { PageHeader } from '@/components/ui';

export default function NotificationsPage() {
  return (
    <>
      <PageHeader title="Notifications" />
      <NotificationsList />
    </>
  );
}
