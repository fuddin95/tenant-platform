import OnboardingFlowContainer from '@/containers/onboarding/OnboardingFlowContainer';
import type { ProfileDocument, TenantReference } from '@/types/codecs';

export type OnboardingViewProps = {
  readonly user: { readonly name: string; readonly email: string };
  readonly initialDocuments: readonly ProfileDocument[];
  readonly initialReferences: readonly TenantReference[];
};

/**
 * Reuses the `.onb-shell` / `.onb-rail` / `.onb-steps` chrome from
 * design-files/onboard.jsx, with the content replaced entirely — see
 * OnboardingFlowContainer for why. The whole shell (rail + step body) lives
 * in one container because both halves are driven by the same step state.
 */
export function OnboardingView({ user, initialDocuments, initialReferences }: OnboardingViewProps) {
  return (
    <OnboardingFlowContainer user={user} initialDocuments={initialDocuments} initialReferences={initialReferences} />
  );
}

export default OnboardingView;
