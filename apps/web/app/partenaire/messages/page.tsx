import { Conversations } from '@/components/Conversations';
import { PageHeader } from '@/components/ui';

export default function PartnerMessagesPage() {
  return (
    <>
      <PageHeader title="Messages" subtitle="Échanges avec vos clients et le support." />
      <Conversations basePath="/partenaire/messages" />
    </>
  );
}
