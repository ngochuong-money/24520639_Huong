interface PagePlaceholderProps {
  title: string;
  description: string;
}

export default function PagePlaceholder({
  title,
  description,
}: PagePlaceholderProps) {
  return (
    <section className="page">
      <p className="eyebrow">EVIDENCEHUB PLATFORM</p>

      <h1>{title}</h1>

      <p className="page-description">{description}</p>

      <div className="panel">
        <h2>Under Development</h2>

        <p>
          This feature will be implemented in the corresponding Lab 6
          exercise.
        </p>
      </div>
    </section>
  );
}
