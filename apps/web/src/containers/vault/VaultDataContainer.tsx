import { redirect } from 'next/navigation';
import {
  fetchCurrentUser,
  fetchProfile,
  fetchMyApplications,
  fetchGrants,
  fetchShareLinks,
  ApiNotFoundError,
  ApiUnauthorizedError,
} from '@/lib/api';
import type { ApplicationData } from '@/components/tenant/GrantManager';
import { VaultDashboardView } from '@/views/vault/VaultDashboardView';

/**
 * VaultDataContainer — the single data-owning container for the tenant
 * vault page. Fetches everything the dashboard needs in one place (rather
 * than splitting into several fetching containers) so the page issues one
 * round of requests instead of several independent ones; everything below
 * it (VaultDashboardView and its children) is given data as props, never
 * fetches on its own.
 */
export async function VaultDataContainer() {
  const user = await fetchCurrentUser().catch((err: unknown) => {
    if (err instanceof ApiUnauthorizedError) redirect('/auth/signin');
    throw err; // unexpected — let the (tenant) segment's error.tsx handle it
  });

  // GET /profile 404s until the tenant has a Profile row (created lazily by
  // the first document upload or reference add) — that's the "empty vault"
  // case, same as the old `db.profile.findUnique` returning null.
  const profile = await fetchProfile().catch((err: unknown) => {
    if (err instanceof ApiNotFoundError) return null;
    throw err;
  });

  const [applications, grants, shareLinks] = await Promise.all([
    fetchMyApplications(),
    fetchGrants(),
    fetchShareLinks(),
  ]);

  // GrantSummary.applicationId is a real foreign key back to the owning
  // Application — join on it directly rather than matching display strings.
  const applicationData: readonly ApplicationData[] = applications.map((app) => ({
    id: app.id,
    propertyAddress: app.propertyAddress,
    landlordName: app.landlordName,
    grants: grants
      .filter((g) => g.applicationId === app.id)
      .map((g) => ({
        id: g.id,
        grantedAt: g.grantedAt,
        expiresAt: g.expiresAt,
        allowedDocs: g.allowedDocs,
        status: g.status,
      })),
  }));

  const uploadedDocTypes = [...new Set((profile?.documents ?? []).map((d) => d.type))];

  return (
    <VaultDashboardView
      user={user}
      profile={profile}
      shareLinks={shareLinks}
      applicationData={applicationData}
      uploadedDocTypes={uploadedDocTypes}
    />
  );
}
