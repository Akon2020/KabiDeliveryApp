import { NotificationsList } from '@/components/NotificationsList';
import { PageHeader } from '@/components/ui';

export default function PartnerNotificationsPage() {
  return (
    <>
      <PageHeader title="Notifications" />
      <NotificationsList partner />
    </>
  );
}
