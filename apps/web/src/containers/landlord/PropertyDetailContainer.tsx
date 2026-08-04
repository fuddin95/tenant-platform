import { notFound } from 'next/navigation';
import PropertyDetailCard from '@/components/landlord/PropertyDetailCard';
import { fetchPublicPropertyByApplySlug, ApiNotFoundError } from '@/lib/api';

export type PropertyDetailContainerProps = {
  readonly slug: string;
};

/**
 * PUBLIC — no session required. Fetches the listing by its apply slug and
 * renders the detail card, or 404s. A non-ACTIVE (FILLED/INACTIVE) listing
 * never reaches this component: GET /properties/apply/:slug 404s for it
 * server-side (see PropertyDetailCard's doc comment), so `ApiNotFoundError`
 * is the only 4xx this needs to special-case — anything else is unexpected
 * and is left to bubble up to app/apply/error.tsx.
 */
export default async function PropertyDetailContainer({ slug }: PropertyDetailContainerProps) {
  const property = await fetchPublicPropertyByApplySlug(slug).catch((err: unknown) => {
    if (err instanceof ApiNotFoundError) notFound();
    throw err;
  });

  return <PropertyDetailCard property={property} applySlug={slug} />;
}
