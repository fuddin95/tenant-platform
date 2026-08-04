import { AppShell } from '@/components/layout/AppShell';

const TenantLayout = ({ children }: { readonly children: React.ReactNode }) => (
  <AppShell>{children}</AppShell>
);

export default TenantLayout;
