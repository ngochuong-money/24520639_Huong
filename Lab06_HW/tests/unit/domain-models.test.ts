import {
  describe,
  expect,
  it,
} from 'vitest';

import {
  Post,
  Reel,
  Story,
  Dossier,
  Streak,
} from '../../apps/api/src/models/domain.models.js';

const USER_ID =
  'a1ddca54-1ce0-48dd-a49e-ec1db0ab6692';

describe('MongoDB domain models', () => {
  it('uses the internal PostgreSQL user UUID', () => {
    const post = new Post({
      authorId: USER_ID,
      text: 'Test post',
    });

    expect(
      post.validateSync(),
    ).toBeUndefined();

    expect(post.authorId).toBe(USER_ID);
  });

  it('rejects an invalid internal user ID', () => {
    const post = new Post({
      authorId: 'invalid-firebase-uid',
      text: 'Test post',
    });

    expect(
      post.validateSync()?.errors.authorId,
    ).toBeDefined();
  });

  it('validates a reel', () => {
    const reel = new Reel({
      authorId: USER_ID,
      title: 'Test reel',
      mediaKey: 'handcam-demo.mp4',
    });

    expect(
      reel.validateSync(),
    ).toBeUndefined();
  });

  it('validates a story', () => {
    const story = new Story({
      authorId: USER_ID,
      mediaId: 'be2aecb7-162e-499e-a929-a81c4efc9072',

      expiresAt: new Date(
        Date.now() + 86400000,
      ),
    });

    expect(
      story.validateSync(),
    ).toBeUndefined();
  });

  it('defaults dossier status to SUBMITTED', () => {
    const dossier = new Dossier({
      authorId: USER_ID,
      title: 'Test dossier',
      summary: 'Test summary',
    });

    expect(
      dossier.verificationStatus,
    ).toBe('SUBMITTED');

    expect(
      dossier.validateSync(),
    ).toBeUndefined();
  });

  it('rejects a negative losing streak', () => {
    const streak = new Streak({
      teamKey: 'man-dan-fc',
      consecutiveLosses: -1,
      updatedById: USER_ID,
    });

    expect(
      streak.validateSync()?.errors
        .consecutiveLosses,
    ).toBeDefined();
  });
});
