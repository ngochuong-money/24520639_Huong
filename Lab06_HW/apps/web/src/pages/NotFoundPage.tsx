import { Link } from 'react-router-dom';

import PageHeader from
  '../components/ui/PageHeader';

import Card from '../components/ui/Card';

import styles from '../styles/Page.module.css';

export default function NotFoundPage() {
  return (
    <>
      <PageHeader
        eyebrow="Error 404"
        title="Page not found"
        description="The requested page does not exist or is no longer available."
      />

      <Card>
        <p>
          Return to the workspace to continue
          exploring S3T Pulse.
        </p>

        <Link
          to="/"
          className={styles.actionLink}
        >
          Return to home
        </Link>
      </Card>
    </>
  );
}
