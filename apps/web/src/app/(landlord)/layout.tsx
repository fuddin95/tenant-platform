import { AppShell } from '@/components/layout/AppShell';

const LandlordLayout = ({ children }: { readonly children: React.ReactNode }) => (
  <AppShell>{children}</AppShell>
);

export default LandlordLayout;
