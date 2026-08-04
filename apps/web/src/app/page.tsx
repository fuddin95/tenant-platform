import { redirect } from 'next/navigation';
import { fetchCurrentUserOrNull } from '@/lib/api';
import { HeroView } from '@/views/landing/HeroView';
import { TrustGapView } from '@/views/landing/TrustGapView';
import { StepsView } from '@/views/landing/StepsView';
import { PrinciplesView } from '@/views/landing/PrinciplesView';
import { CTAView } from '@/views/landing/CTAView';

const HomePage = async () => {
  // Public landing page: signed-out is the common case, so use the
  // null-returning variant rather than treating a 401 as an error.
  const user = await fetchCurrentUserOrNull();

  if (user?.role === 'LANDLORD') redirect('/dashboard');
  if (user?.role === 'TENANT') redirect('/profile');

  return (
    <main className="screen">
      <HeroView />
      <TrustGapView />
      <StepsView />
      <PrinciplesView />
      <CTAView />
    </main>
  );
};

export default HomePage;
