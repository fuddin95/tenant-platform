import PropertyDetailContainer from '@/containers/landlord/PropertyDetailContainer';

export type PropertyDetailViewProps = {
  readonly slug: string;
};

/**
 * Public listing detail screen (TICKET-045, `/apply/[slug]`). No internal
 * Suspense boundary here: the route already has
 * app/apply/loading.tsx / app/apply/error.tsx as the segment's loading/error
 * UI (Next.js App Router convention), so nesting another boundary around a
 * single fetch would be redundant.
 */
export default function PropertyDetailView({ slug }: PropertyDetailViewProps) {
  return <PropertyDetailContainer slug={slug} />;
}
