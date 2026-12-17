import {
  Link,
  useParams,
} from 'react-router-dom';

import {
  dossierIdSchema,
} from '../../../utils/route-validation';

import PageHeader from
  '../../../components/ui/PageHeader';

import Card from
  '../../../components/ui/Card';

import {
  EmptyState,
  ErrorState,
} from '../../../components/ui/Feedback';

import styles from
  '../../../styles/Page.module.css';

export default function DossierDetailPage() {
  const { id } = useParams();

  const result = dossierIdSchema.safeParse(id);

  if (!result.success) {
    return (
      <>
        <PageHeader
          eyebrow="Justice Hub"
          title="Invalid dossier"
          description="The requested dossier identifier is invalid."
        />

        <Card>
          <ErrorState
            message="A valid dossier identifier is required."
          />

          <Link
            to="/justice/dossiers"
            className={styles.actionLink}
          >
            Return to dossiers
          </Link>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Justice Hub"
        title="Dossier details"
        description={`Dossier reference: ${result.data}`}
      />

      <Card>
        <EmptyState
          title="Dossier service unavailable"
          description="This identifier has a valid format, but the dossier service has not been connected."
        />

        <Link
          to="/justice/dossiers"
          className={styles.actionLink}
        >
          Return to dossiers
        </Link>
      </Card>
    </>
  );
}
