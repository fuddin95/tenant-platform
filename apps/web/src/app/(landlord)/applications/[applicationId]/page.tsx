import ApplicationDetailView from '@/views/landlord/ApplicationDetailView';

type Props = {
  readonly params: Promise<{ readonly applicationId: string }>;
};

export default async function ApplicationDetailPage({ params }: Props) {
  const { applicationId } = await params;
  return <ApplicationDetailView applicationId={applicationId} />;
}
