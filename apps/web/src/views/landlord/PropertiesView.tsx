import { Suspense } from 'react';
import PropertiesContainer from '@/containers/landlord/PropertiesContainer';

/**
 * Landlord portfolio screen (TICKET-045). A view assembles containers +
 * components into a complete UI region (Layer 3, docs/FRONTEND_ENGINEERING.md)
 * — the Suspense boundary here is what gives PropertiesContainer's server-side
 * fetch a real "loading" state, since there is no client-side spinner
 * possible for a Server Component fetch.
 */
export default function PropertiesView() {
  return (
    <Suspense fallback={<PropertiesSkeleton />}>
      <PropertiesContainer />
    </Suspense>
  );
}

function PropertiesSkeleton() {
  return (
    <main className="main" style={{ flex: 1 }} aria-busy="true" aria-label="Loading properties">
      <div
        className="serif"
        style={{ height: 40, width: 260, borderRadius: 8, background: 'var(--glass)', marginBottom: 32 }}
      />
      <div className="vault-cards">
        {[0, 1, 2].map((i) => (
          <div key={i} className="doc-tile" style={{ height: 160 }} />
        ))}
      </div>
    </main>
  );
}
