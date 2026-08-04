import { Suspense } from 'react';
import ShareTokenContainer from '@/containers/landlord/ShareTokenContainer';

export type ShareTokenViewProps = {
  readonly token: string;
};

/** Public share-token recipient screen (TICKET-046, `/v/[token]`). */
export default function ShareTokenView({ token }: ShareTokenViewProps) {
  return (
    <Suspense fallback={<ShareTokenSkeleton />}>
      <ShareTokenContainer token={token} />
    </Suspense>
  );
}

function ShareTokenSkeleton() {
  return (
    <div className="lv-page" aria-busy="true" aria-label="Checking access">
      <div className="lv-profile" style={{ height: 140 }} />
      <div className="lv-fact" style={{ height: 140, marginTop: 24 }} />
    </div>
  );
}
