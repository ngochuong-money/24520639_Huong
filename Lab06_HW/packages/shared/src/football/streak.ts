import {
  TEAM_ID,
  type Match,
  type Standings,
} from "../schemas/football.schema.js";

export function mergeMatch(
  matches: Match[],
  incoming: Match,
): Match[] {
  const existing = matches.find(
    match => match.id === incoming.id,
  );

  if (
    existing &&
    existing.revision >= incoming.revision
  ) {
    return matches;
  }

  return [
    ...matches.filter(
      match => match.id !== incoming.id,
    ),
    incoming,
  ];
}

export function sortMatches(matches: Match[]) {
  return [...matches].sort(
    (a, b) =>
      Date.parse(a.playedAt) -
      Date.parse(b.playedAt) ||
      a.id.localeCompare(b.id),
  );
}

export function getMatchResult(
  match: Match,
): "W" | "D" | "L" | null {
  if (
    match.status !== "FINISHED" ||
    match.goalsFor === null ||
    match.goalsAgainst === null
  ) {
    return null;
  }

  if (match.goalsFor > match.goalsAgainst) {
    return "W";
  }

  if (match.goalsFor === match.goalsAgainst) {
    return "D";
  }

  return "L";
}

export function calculateLosingStreak(
  matches: Match[],
): number {
  const unique = matches.reduce<Match[]>(
    mergeMatch,
    [],
  );

  return sortMatches(unique).reduce(
    (streak, match) => {
      const result = getMatchResult(match);

      if (result === null) return streak;

      return result === "L"
        ? streak + 1
        : 0;
    },
    0,
  );
}

function isComplete(standings: Standings) {
  return (
    standings.rows.length === standings.expectedTeams &&
    new Set(
      standings.rows.map(row => row.position),
    ).size === standings.expectedTeams &&
    standings.rows.every(
      row =>
        row.position >= 1 &&
        row.position <= standings.expectedTeams,
    )
  );
}

export function getStandingSummary(
  current: Standings | null,
  previous: Standings | null,
) {
  const team = current?.rows.find(
    row => row.teamId === TEAM_ID,
  );

  const previousTeam = previous?.rows.find(
    row => row.teamId === TEAM_ID,
  );

  const complete = Boolean(
    current && isComplete(current),
  );

  const comparable = Boolean(
    current &&
    previous &&
    current.season === previous.season &&
    current.expectedTeams === previous.expectedTeams &&
    isComplete(current) &&
    isComplete(previous),
  );

  return {
    position: team?.position ?? null,

    totalTeams: current?.expectedTeams ?? null,

    points: team?.points ?? null,

    complete,

    secondFromBottom:
      complete && current && team
        ? team.position === current.expectedTeams - 1
        : null,

    delta:
      comparable && team && previousTeam
        ? previousTeam.position - team.position
        : null,
  };
}
