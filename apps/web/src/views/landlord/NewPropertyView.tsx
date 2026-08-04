import { Suspense } from 'react';
import NewPropertyContainer from '@/containers/landlord/NewPropertyContainer';

/** "List a property" screen (TICKET-045). See PropertiesView for the Suspense rationale. */
export default function NewPropertyView() {
  return (
    <Suspense fallback={<NewPropertySkeleton />}>
      <NewPropertyContainer />
    </Suspense>
  );
}

function NewPropertySkeleton() {
  return (
    <main className="main" style={{ flex: 1, maxWidth: 640 }} aria-busy="true" aria-label="Loading form">
      <div style={{ height: 40, width: 320, borderRadius: 8, background: 'var(--glass)', marginBottom: 28 }} />
      <div className="card" style={{ height: 420 }} />
    </main>
  );
}
