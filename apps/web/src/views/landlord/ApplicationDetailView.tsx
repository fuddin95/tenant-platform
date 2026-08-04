import { Suspense } from 'react';
import ApplicationDetailContainer from '@/containers/landlord/ApplicationDetailContainer';

export type ApplicationDetailViewProps = {
  readonly applicationId: string;
};

/** Landlord's applicant screen (TICKET-046, `/applications/[applicationId]`). */
export default function ApplicationDetailView({ applicationId }: ApplicationDetailViewProps) {
  return (
    <Suspense fallback={<ApplicationDetailSkeleton />}>
      <ApplicationDetailContainer applicationId={applicationId} />
    </Suspense>
  );
}

function ApplicationDetailSkeleton() {
  return (
    <main className="main" style={{ flex: 1 }} aria-busy="true" aria-label="Loading applicant">
      <div style={{ height: 16, width: 140, borderRadius: 6, background: 'var(--glass)', marginBottom: 20 }} />
      <div className="lv-profile" style={{ height: 140 }} />
      <div className="lv-grid" style={{ marginTop: 24 }}>
        <div className="lv-fact" style={{ height: 160 }} />
        <div className="lv-fact lv-fact-wide" style={{ height: 200 }} />
      </div>
    </main>
  );
}
