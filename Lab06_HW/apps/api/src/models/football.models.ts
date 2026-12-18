import { Schema, model } from "mongoose";

const matchSchema = new Schema(
  {
    _id: {
      type: String,
      required: true,
    },

    season: {
      type: String,
      required: true,
    },

    opponent: {
      type: String,
      required: true,
      maxlength: 100,
    },

    playedAt: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ["SCHEDULED", "FINISHED"],
      required: true,
    },

    goalsFor: {
      type: Number,
      default: null,
      min: 0,
      max: 99,
    },

    goalsAgainst: {
      type: Number,
      default: null,
      min: 0,
      max: 99,
    },

    revision: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  {
    timestamps: true,
    collection: "football_matches",
    strict: "throw",
  },
);

matchSchema.index({
  season: 1,
  playedAt: -1,
});

const standingRowSchema = new Schema(
  {
    teamId: {
      type: String,
      required: true,
    },

    teamName: {
      type: String,
      required: true,
    },

    position: {
      type: Number,
      required: true,
      min: 1,
    },

    played: {
      type: Number,
      required: true,
      min: 0,
    },

    points: {
      type: Number,
      required: true,
    },
  },
  { _id: false },
);

const standingsSnapshotSchema = new Schema(
  {
    season: {
      type: String,
      required: true,
    },

    revision: {
      type: Number,
      required: true,
    },

    updatedAt: {
      type: Date,
      required: true,
    },

    expectedTeams: {
      type: Number,
      required: true,
      min: 2,
      max: 100,
    },

    rows: {
      type: [standingRowSchema],
      required: true,
    },
  },
  { _id: false },
);

const standingsStateSchema = new Schema(
  {
    _id: {
      type: String,
      required: true,
    },

    current: {
      type: standingsSnapshotSchema,
      required: true,
    },

    previous: {
      type: standingsSnapshotSchema,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "football_standings",
  },
);

export const FootballMatch = model(
  "FootballMatch",
  matchSchema,
);

export const FootballStandings = model(
  "FootballStandings",
  standingsStateSchema,
);
