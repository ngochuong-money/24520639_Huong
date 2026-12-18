import mongoose from "mongoose";
import { z } from "zod";

import {
  matchSchema,
  standingsSchema,
  footballDashboardSchema,
  standingsStateSchema,
  type Match,
  type Standings,
} from "@s3t/shared";

import {
  FootballMatch,
  FootballStandings,
} from "../models/football.models.js";

const STANDINGS_ID = "man-dan-fc-league";

const storedMatchSchema = z.object({ ...matchSchema.shape, id: z.string().optional(), _id: z.string(), playedAt: z.date() });

const storedStandingsSchema = z.object({ ...standingsSchema.shape, updatedAt: z.date() });

const storedStateSchema = z.object({
  current: storedStandingsSchema,
  previous: storedStandingsSchema.nullable(),
});

export function toMatch(document: unknown) {
  const stored = storedMatchSchema.parse(document);

  const { _id, playedAt, id: _storedId, ...data } = stored;

  return matchSchema.parse({
    ...data,
    id: _id,
    playedAt: playedAt.toISOString(),
  });
}

function toStandings(document: unknown) {
  const stored = storedStandingsSchema.parse(document);

  return standingsSchema.parse({
    ...stored,
    updatedAt: stored.updatedAt.toISOString(),
  });
}

export function toStandingsState(document: unknown) {
  const stored = storedStateSchema.parse(document);

  return standingsStateSchema.parse({
    current: toStandings(stored.current),

    previous: stored.previous
      ? toStandings(stored.previous)
      : null,
  });
}

function duplicateKey(error: unknown) {
  return (
    error instanceof mongoose.mongo.MongoServerError &&
    error.code === 11000
  );
}

export async function getFootballDashboard() {
  const [matches, standings] = await Promise.all([
    FootballMatch.find()
      .sort({ playedAt: 1 })
      .lean(),

    FootballStandings.findById(
      STANDINGS_ID,
    ).lean(),
  ]);

  return footballDashboardSchema.parse({
    matches: matches.map(toMatch),

    standings: standings
      ? toStandingsState(standings)
      : null,
  });
}

export async function updateMatch(input: Match) {
  const { id, playedAt, ...data } = input;

  try {
    const updated = await FootballMatch.findOneAndUpdate(
      {
        _id: id,
        revision: { $lt: input.revision },
      },
      {
        $set: {
          ...data,
          playedAt: new Date(playedAt),
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      },
    ).lean();

    if (updated) {
      return {
        applied: true,
        match: toMatch(updated),
      };
    }
  } catch (error) {
    if (!duplicateKey(error)) throw error;
  }

  const current = await FootballMatch.findById(id)
    .lean()
    .orFail();

  return {
    applied: false,
    match: toMatch(current),
  };
}

export async function updateStandings(
  input: Standings,
) {
  const incoming = {
    ...input,
    updatedAt: new Date(input.updatedAt),
  };

  try {
    const updated =
      await FootballStandings.findOneAndUpdate(
        {
          _id: STANDINGS_ID,

          $or: [
            {
              "current.revision": {
                $lt: input.revision,
              },
            },
            {
              current: { $exists: false },
            },
          ],
        },
        [
          {
            $set: {
              previous: {
                $ifNull: ["$current", null],
              },

              current: {
                $literal: incoming,
              },
            },
          },
        ],
        {
          new: true,
          upsert: true,
        },
      ).lean();

    if (updated) {
      return {
        applied: true,
        standings: toStandingsState(updated),
      };
    }
  } catch (error) {
    if (!duplicateKey(error)) throw error;
  }

  const current =
    await FootballStandings.findById(
      STANDINGS_ID,
    ).lean().orFail();

  return {
    applied: false,
    standings: toStandingsState(current),
  };
}
