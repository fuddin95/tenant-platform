import PropertyDetailView from '@/views/landlord/PropertyDetailView';

type PageParams = {
  readonly params: {
    readonly slug: string;
  };
};

const ApplyPage = ({ params }: PageParams) => <PropertyDetailView slug={params.slug} />;

export default ApplyPage;
