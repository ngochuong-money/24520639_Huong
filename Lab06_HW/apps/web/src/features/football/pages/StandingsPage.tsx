import FeaturePage from
  '../../../components/ui/FeaturePage';

export default function StandingsPage() {
  return (
    <FeaturePage
      eyebrow="Track B — Man Dan FC"
      title="League Standings"
      description="Monitor league positions and relegation table changes."
      emptyTitle="Standings are not available yet"
      emptyDescription="The league standings service has not been connected."
    />
  );
}
