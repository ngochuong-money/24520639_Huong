import { Link } from "react-router";

export default function NotFoundPage() {
  return (
    <section className="page">
      <h1>404 — Page Not Found</h1>

      <p>The requested page does not exist.</p>

      <Link to="/">Return to Social Feed</Link>
    </section>
  );
}
