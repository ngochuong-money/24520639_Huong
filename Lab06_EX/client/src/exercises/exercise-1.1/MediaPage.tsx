import { Link } from "react-router";

import styles from "../../shared/styles/InfoPage.module.css";

const safeguards = [
  {
    id: "types",
    title: "Allowed images",
    description: "JPEG, PNG and WebP only, up to 5 MB. The server re-checks the uploaded bytes.",
  },
  {
    id: "signed",
    title: "Signed direct upload",
    description:
      "The API signs a 300-second URL; the image goes straight to Cloudflare R2 without the Firebase token.",
  },
  {
    id: "ownership",
    title: "Ownership check",
    description: "Only the signed-in author can complete and publish an upload they created.",
  },
  {
    id: "metadata",
    title: "Metadata only",
    description: "MongoDB stores the caption and a trusted media URL, never the image binary.",
  },
];

export default function MediaPage() {
  return (
    <section className={styles.page} aria-labelledby="media-title">
      <header>
        <p className="eyebrow">EXERCISES 1.1–1.2 · SPRINT 2</p>

        <h1 id="media-title">Media Upload</h1>

        <p className={styles.lead}>
          Evidence images are uploaded from the feed with live progress, cancellation and retry.
        </p>
      </header>

      <ul className={styles.grid}>
        {safeguards.map((item) => (
          <li key={item.id} className={styles.card}>
            <h2>{item.title}</h2>

            <p>{item.description}</p>
          </li>
        ))}
      </ul>

      <section className={styles.panel} aria-labelledby="media-start-title">
        <h2 id="media-start-title">Submit evidence</h2>

        <p>Sign in, then use the submission form on the Social Feed.</p>

        <Link className={styles.action} to="/">
          Go to Social Feed
        </Link>
      </section>
    </section>
  );
}
