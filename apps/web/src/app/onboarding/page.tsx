import { redirect } from 'next/navigation';
import { fetchCurrentUser, fetchProfile, ApiNotFoundError, ApiUnauthorizedError } from '@/lib/api';
import OnboardingView from '@/views/onboarding/OnboardingView';

// Reached automatically right after a brand-new TENANT signs up (both the
// email+password path in lib/actions/auth.ts's signUpAction and the Google
// OAuth path in lib/actions/selectRole.ts redirect here), and directly at
// /onboarding for any already-authenticated tenant. Landlords have no
// Profile/Document/Reference to set up, so they're bounced to /dashboard.
export default async function OnboardingPage() {
  const user = await fetchCurrentUser().catch((err: unknown) => {
    if (err instanceof ApiUnauthorizedError) redirect('/auth/signin');
    throw err;
  });

  if (user.role !== 'TENANT') redirect('/dashboard');

  // GET /profile 404s until the tenant has a Profile row (created lazily by
  // the first document upload or reference add) — that's the ordinary
  // "brand new, nothing yet" case, not an error.
  const profile = await fetchProfile().catch((err: unknown) => {
    if (err instanceof ApiNotFoundError) return null;
    throw err;
  });

  return (
    <OnboardingView
      user={{ name: user.name, email: user.email }}
      initialDocuments={profile?.documents ?? []}
      initialReferences={profile?.references ?? []}
    />
  );
}
