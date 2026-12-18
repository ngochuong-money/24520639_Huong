import { describe, expect, it } from "vitest";

import {
  calculateLosingStreak,
  mergeMatch,
  getStandingSummary,
} from "../../packages/shared/src/football/streak.js";

import type {
  Match,
  Standings,
} from "../../packages/shared/src/schemas/football.schema.js";

function match(
  day: number,
  goalsFor: number,
  goalsAgainst: number,
  revision = 1,
): Match {
  return {
    id: `00000000-0000-4000-8000-${String(day).padStart(12, "0")}`,
    season: "2026",
    opponent: `Test team ${day}`,
    playedAt: `2026-12-${String(day).padStart(2, "0")}T12:00:00.000Z`,
    status: "FINISHED",
    goalsFor,
    goalsAgainst,
    revision,
  };
}

describe("Losing streak regression", () => {
  it("counts consecutive losses", () => {
    expect(calculateLosingStreak([
      match(1, 0, 2),
      match(2, 1, 3),
      match(3, 0, 1),
    ])).toBe(3);
  });

  it("resets after a draw", () => {
    expect(calculateLosingStreak([
      match(1, 0, 2),
      match(2, 1, 1),
    ])).toBe(0);
  });

  it("resets after a win", () => {
    expect(calculateLosingStreak([
      match(1, 0, 2),
      match(2, 2, 0),
    ])).toBe(0);
  });

  it("sorts out-of-order matches", () => {
    expect(calculateLosingStreak([
      match(3, 0, 1),
      match(1, 2, 0),
      match(2, 0, 2),
    ])).toBe(2);
  });

  it("does not count duplicate matches", () => {
    const loss = match(1, 0, 2);

    expect(
      calculateLosingStreak([loss, loss]),
    ).toBe(1);
  });

  it("ignores scheduled matches", () => {
    const scheduled: Match = {
      ...match(2, 0, 0),
      status: "SCHEDULED",
      goalsFor: null,
      goalsAgainst: null,
    };

    expect(calculateLosingStreak([
      match(1, 0, 2),
      scheduled,
    ])).toBe(1);
  });

  it("ignores stale revisions", () => {
    const current = match(1, 2, 0, 3);
    const stale = match(1, 0, 2, 2);

    expect(mergeMatch([current], stale))
      .toEqual([current]);
  });

  it("recalculates after result correction", () => {
    const original = match(1, 0, 2);
    const corrected = match(1, 2, 0, 2);

    expect(calculateLosingStreak(
      mergeMatch([original], corrected),
    )).toBe(0);
  });

  it("handles empty history", () => {
    expect(calculateLosingStreak([])).toBe(0);
  });
});

const standings: Standings = {
  season: "2026",
  revision: 1,
  updatedAt: "2026-12-18T00:00:00.000Z",
  expectedTeams: 3,

  rows: [
    {
      teamId: "team-a",
      teamName: "Team A",
      position: 1,
      played: 10,
      points: 25,
    },
    {
      teamId: "man-dan-fc",
      teamName: "Man Dan FC",
      position: 2,
      played: 10,
      points: 10,
    },
    {
      teamId: "team-b",
      teamName: "Team B",
      position: 3,
      played: 10,
      points: 5,
    },
  ],
};

describe("Standings regression", () => {
  it("detects second-from-bottom position", () => {
    expect(
      getStandingSummary(standings, null)
        .secondFromBottom,
    ).toBe(true);
  });

  it("does not infer rank from incomplete data", () => {
    const result = getStandingSummary({
      ...standings,
      expectedTeams: 20,
    }, null);

    expect(result.secondFromBottom).toBeNull();
  });

  it("calculates positive rank improvement", () => {
    const previous: Standings = {
      ...standings,
      rows: standings.rows.map(row => ({
        ...row,
        position:
          row.position === 2 ? 3 :
          row.position === 3 ? 2 :
          row.position,
      })),
    };

    expect(
      getStandingSummary(standings, previous).delta,
    ).toBe(1);
  });
});
