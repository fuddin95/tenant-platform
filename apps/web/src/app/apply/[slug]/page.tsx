import { notFound } from 'next/navigation';
import Link from 'next/link';
import Button from '@/components/ui/Button';
import { fetchPublicPropertyByApplySlug, ApiNotFoundError } from '@/lib/api';

type PageParams = {
  readonly params: {
    readonly slug: string;
  };
};

const ApplyPage = async ({ params }: PageParams) => {
  // PUBLIC route — no session required. GET /properties/apply/:slug is the
  // one endpoint on the typed client that doesn't need auth.
  const property = await fetchPublicPropertyByApplySlug(params.slug).catch((err: unknown) => {
    if (err instanceof ApiNotFoundError) notFound();
    throw err; // unexpected — let the route's error.tsx boundary handle it
  });

  const formatter = new Intl.NumberFormat('en-CA', {
    style: 'currency',
    currency: 'CAD',
  });
  const formattedRent = formatter.format(property.rent);

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-xl">
        {/* Header with wordmark */}
        <div className="text-center mb-12">
          <h1 className="font-serif text-4xl font-bold text-fg-1 mb-2">RentalTrust</h1>
        </div>

        {/* Property card */}
        <div className="bg-surface-1 border border-border-1 rounded-lg p-8">
          {/* Address */}
          <h2 className="font-serif text-3xl font-bold text-fg-1 mb-1">{property.address}</h2>

          {/* City */}
          <p className="text-fg-2 mb-6">{property.city}</p>

          {/* Details row */}
          <p className="text-fg-1 mb-8">
            {property.bedrooms} {property.bedrooms === 1 ? 'bedroom' : 'bedrooms'} · {formattedRent}/mo
          </p>

          {/* Apply section — PublicPropertyCodec does not carry `status`,
              so this can no longer gate on ACTIVE/FILLED/INACTIVE the way
              the previous Prisma-backed version did. See migration report:
              the backend's public apply-slug lookup would need to either
              expose status or 404 non-ACTIVE listings for this branch to
              come back. Until then, submitApplication's own server-side
              validation is the enforcement point for unavailable listings. */}
          <div className="space-y-4">
            <Link href={`/apply/${params.slug}/submit`} className="block">
              <Button variant="primary" className="w-full">
                Apply for this property
              </Button>
            </Link>
            <p className="text-center text-fg-3 text-sm">
              You&apos;ll need to sign in to complete your application.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ApplyPage;
