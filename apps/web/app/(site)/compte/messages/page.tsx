import { Conversations } from '@/components/Conversations';
import { PageHeader } from '@/components/ui';

export default function MessagesPage() {
  return (
    <>
      <PageHeader
        title="Messages"
        subtitle="Échanges avec les commerces, coursiers, conducteurs et le support."
      />
      <Conversations basePath="/compte/messages" />
    </>
  );
}
