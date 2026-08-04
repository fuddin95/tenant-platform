import ShareTokenView from '@/views/landlord/ShareTokenView';

type Props = {
  readonly params: Promise<{ readonly token: string }>;
};

export default async function ShareLinkPage({ params }: Props) {
  const { token } = await params;
  return <ShareTokenView token={token} />;
}
