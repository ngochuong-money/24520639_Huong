import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="not-found">
      <p className="eyebrow">Error 404</p>

      <h1>Page not found</h1>

      <p>
        The requested page does not exist.
      </p>

      <Link className="primary-link" to="/">
        Return to home
      </Link>
    </section>
  );
}
