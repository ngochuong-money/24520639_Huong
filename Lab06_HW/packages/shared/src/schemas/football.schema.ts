import { z } from "zod";

export const FOOTBALL_CHANNEL = "s3t-football";
export const FOOTBALL_EVENT = "football-delta";

export const TEAM_ID = "man-dan-fc";

export const matchIdSchema = z.uuid();

export const matchSchema = z.strictObject({
  id: matchIdSchema,
  season: z.string().min(1).max(30),
  opponent: z.string().trim().min(1).max(100),
  playedAt: z.iso.datetime(),

  status: z.enum(["SCHEDULED", "FINISHED"]),

  goalsFor: z.number().int().min(0).max(99).nullable(),
  goalsAgainst: z.number().int().min(0).max(99).nullable(),

  revision: z.number().int().positive(),
}).superRefine((match, ctx) => {
  const hasScores =
    match.goalsFor !== null &&
    match.goalsAgainst !== null;

  if (
    (match.status === "FINISHED" && !hasScores) ||
    (match.status === "SCHEDULED" &&
      (match.goalsFor !== null ||
        match.goalsAgainst !== null))
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["status"],
      message: "Invalid match scores for current status",
    });
  }
});

export const standingRowSchema = z.strictObject({
  teamId: z.string().regex(/^[a-z0-9-]+$/),
  teamName: z.string().trim().min(1).max(100),
  position: z.number().int().positive(),
  played: z.number().int().nonnegative(),
  points: z.number().int(),
});

export const standingsSchema = z.strictObject({
  season: z.string().min(1).max(30),
  revision: z.number().int().positive(),
  updatedAt: z.iso.datetime(),
  expectedTeams: z.number().int().min(2).max(100),
  rows: z.array(standingRowSchema).max(100),
}).superRefine((data, ctx) => {
  const ids = new Set(data.rows.map(row => row.teamId));
  const positions = new Set(
    data.rows.map(row => row.position),
  );

  if (
    ids.size !== data.rows.length ||
    positions.size !== data.rows.length ||
    data.rows.length > data.expectedTeams ||
    data.rows.some(
      row => row.position > data.expectedTeams,
    )
  ) {
    ctx.addIssue({
      code: "custom",
      message: "Invalid or duplicate standings rows",
    });
  }
});

export const standingsStateSchema = z.object({
  current: standingsSchema,
  previous: standingsSchema.nullable(),
});

export const footballDashboardSchema = z.object({
  matches: z.array(matchSchema),
  standings: standingsStateSchema.nullable(),
});

export const footballDeltaSchema = z.discriminatedUnion(
  "type",
  [
    z.object({
      type: z.literal("match.upsert"),
      match: matchSchema,
    }),

    z.object({
      type: z.literal("standings.update"),
      standings: standingsStateSchema,
    }),
  ],
);

export type Match = z.infer<typeof matchSchema>;
export type Standings = z.infer<typeof standingsSchema>;
export type StandingsState = z.infer<
  typeof standingsStateSchema
>;
export type FootballDashboard = z.infer<
  typeof footballDashboardSchema
>;
export type FootballDelta = z.infer<
  typeof footballDeltaSchema
>;
