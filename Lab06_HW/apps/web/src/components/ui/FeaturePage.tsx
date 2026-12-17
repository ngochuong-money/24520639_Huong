import Card from './Card';

import PageHeader from './PageHeader';

import { EmptyState } from './Feedback';

interface FeaturePageProps {
  eyebrow: string;
  title: string;
  description: string;
  emptyTitle: string;
  emptyDescription: string;
}

export default function FeaturePage({
  eyebrow,
  title,
  description,
  emptyTitle,
  emptyDescription,
}: FeaturePageProps) {
  return (
    <>
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
      />

      <Card aria-label={title}>
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
        />
      </Card>
    </>
  );
}
