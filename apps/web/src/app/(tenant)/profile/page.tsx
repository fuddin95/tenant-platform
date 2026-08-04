import { VaultDataContainer } from '@/containers/vault/VaultDataContainer';

// Route shell only (CLAUDE.md: pages are Layer 4, max 30 lines, render one
// view). All fetching lives in VaultDataContainer; all layout/composition
// lives in views/vault/VaultDashboardView.
function TenantProfilePage() {
  return <VaultDataContainer />;
}

export default TenantProfilePage;
