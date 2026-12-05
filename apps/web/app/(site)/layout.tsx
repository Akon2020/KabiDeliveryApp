import { PublicShell } from '@/components/layout/PublicShell';

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <PublicShell>{children}</PublicShell>;
}
