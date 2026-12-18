import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import {
  FootballMatch,
  FootballStandings,
} from '../../apps/api/src/models/football.models.js';

import { Story } from '../../apps/api/src/models/domain.models.js';
import { MediaAsset } from '../../apps/api/src/models/media.model.js';

import {
  getFootballDashboard,
  updateMatch,
  updateStandings,
} from '../../apps/api/src/services/football.service.js';

import {
  createStory,
  getFeedSnapshot,
} from '../../apps/api/src/services/feed.service.js';

import {
  calculateLosingStreak,
  getStandingSummary,
  type Match,
  type Standings,
} from '../../packages/shared/src/index.js';

const dbName = `s3t_football_test_${randomUUID()}`;

function match(day: number, goalsFor: number, goalsAgainst: number, revision = 1): Match {
  return {
    id: `00000000-0000-4000-8000-${String(day).padStart(12, '0')}`,
    season: 'test-2026',
    opponent: `Integration Team ${day}`,
    playedAt: `2026-12-${String(day).padStart(2, '0')}T12:00:00.000Z`,
    status: 'FINISHED',
    goalsFor,
    goalsAgainst,
    revision,
  };
}

function table(revision: number, manDanPosition: number): Standings {
  const others = Array.from({ length: 19 }, (_, index) => `team-${index + 1}`);
  const order = [...others];
  order.splice(manDanPosition - 1, 0, 'man-dan-fc');

  return {
    season: 'test-2026',
    revision,
    updatedAt: `2026-12-1${revision}T00:00:00.000Z`,
    expectedTeams: 20,
    rows: order.map((teamId, index) => ({
      teamId,
      teamName: teamId,
      position: index + 1,
      played: 10,
      points: 30 - index,
    })),
  };
}

beforeAll(async () => {
  const uri = process.env.TEST_MONGODB_URI;

  if (!uri) {
    throw new Error('TEST_MONGODB_URI is required');
  }

  await mongoose.connect(uri, { dbName });
  await Promise.all([
    FootballMatch.init(),
    FootballStandings.init(),
    Story.init(),
    MediaAsset.init(),
  ]);
});

beforeEach(async () => {
  await Promise.all([
    FootballMatch.deleteMany({}),
    FootballStandings.deleteMany({}),
    Story.deleteMany({}),
  ]);
});

afterAll(async () => {
  if (mongoose.connection.name === dbName) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

describe('Football persistence', () => {
  it('derives the streak from stored history and resets after a draw or win', async () => {
    for (const item of [match(1, 0, 2), match(2, 1, 3), match(3, 0, 1)]) {
      await updateMatch(item);
    }

    expect(calculateLosingStreak((await getFootballDashboard()).matches)).toBe(3);

    await updateMatch(match(4, 1, 1));
    expect(calculateLosingStreak((await getFootballDashboard()).matches)).toBe(0);

    await updateMatch(match(5, 2, 0));
    expect(calculateLosingStreak((await getFootballDashboard()).matches)).toBe(0);
  });

  it('ignores duplicate and stale revisions, applies corrections', async () => {
    const first = await updateMatch(match(1, 0, 2, 2));
    expect(first.applied).toBe(true);

    const duplicate = await updateMatch(match(1, 0, 2, 2));
    expect(duplicate.applied).toBe(false);

    const stale = await updateMatch(match(1, 5, 0, 1));
    expect(stale.applied).toBe(false);
    expect(stale.match.goalsFor).toBe(0);

    const corrected = await updateMatch(match(1, 2, 0, 3));
    expect(corrected.applied).toBe(true);

    const { matches } = await getFootballDashboard();
    expect(matches).toHaveLength(1);
    expect(calculateLosingStreak(matches)).toBe(0);
  });

  it('applies exactly one of several concurrent identical updates', async () => {
    const results = await Promise.all(
      Array.from({ length: 5 }, () => updateMatch(match(7, 0, 1, 1))),
    );

    expect(results.filter((result) => result.applied)).toHaveLength(1);
    expect(await FootballMatch.countDocuments()).toBe(1);
  });

  it('keeps the previous standings snapshot and rejects stale tables', async () => {
    await updateStandings(table(1, 19));
    const moved = await updateStandings(table(2, 18));
    expect(moved.applied).toBe(true);

    const stale = await updateStandings(table(1, 20));
    expect(stale.applied).toBe(false);

    const { standings } = await getFootballDashboard();
    expect(standings?.current.revision).toBe(2);
    expect(standings?.previous?.revision).toBe(1);

    const summary = getStandingSummary(
      standings?.current ?? null,
      standings?.previous ?? null,
    );
    expect(summary.delta).toBe(1);
    expect(summary.secondFromBottom).toBe(false);

    expect(getStandingSummary(table(1, 19), null).secondFromBottom).toBe(true);
  });
});

describe('Football fan reaction Stories', () => {
  const ownerId = randomUUID();
  const mediaId = randomUUID();

  beforeEach(async () => {
    await MediaAsset.deleteMany({});
    await MediaAsset.create({
      _id: mediaId,
      ownerId,
      objectKey: `test/${mediaId}.png`,
      contentType: 'image/png',
      size: 1024,
      etag: 'test-etag',
      kind: 'image',
    });
  });

  it('requires a finished match and keeps storylines separate', async () => {
    const finished = match(1, 0, 2);
    const scheduled: Match = {
      ...match(9, 0, 0),
      status: 'SCHEDULED',
      goalsFor: null,
      goalsAgainst: null,
    };

    await updateMatch(finished);
    await updateMatch(scheduled);

    await expect(createStory(ownerId, {
      caption: 'Not yet played',
      mediaId,
      storyline: 'FOOTBALL',
      matchId: scheduled.id,
    })).rejects.toMatchObject({ status: 400, code: 'INVALID_MATCH' });

    await expect(createStory(ownerId, {
      caption: 'Wrong storyline',
      mediaId,
      matchId: finished.id,
    })).rejects.toMatchObject({ status: 400, code: 'INVALID_STORYLINE' });

    const reaction = await createStory(ownerId, {
      caption: 'Another defeat',
      mediaId,
      storyline: 'FOOTBALL',
      matchId: finished.id,
    });

    expect(reaction.storyline).toBe('FOOTBALL');
    expect(reaction.matchId).toBe(finished.id);

    await createStory(ownerId, { caption: 'Incident', mediaId });

    const football = await getFeedSnapshot(undefined, undefined, 'FOOTBALL');
    const justice = await getFeedSnapshot(undefined, undefined, 'JUSTICE');

    expect(football.stories.map((story) => story.caption)).toEqual(['Another defeat']);
    expect(justice.stories.map((story) => story.caption)).toEqual(['Incident']);
  });
});
