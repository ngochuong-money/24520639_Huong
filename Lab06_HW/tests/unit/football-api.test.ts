import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';

vi.mock('../../apps/api/src/services/football.service.js', () => ({
  getFootballDashboard: vi.fn(async () => ({ matches: [], standings: null })),
  updateMatch: vi.fn(async (match: unknown) => ({ applied: true, match })),
  updateStandings: vi.fn(async () => ({ applied: true, standings: null })),
}));

import { createApp } from '../../apps/api/src/app.js';
import {
  updateMatch,
  updateStandings,
} from '../../apps/api/src/services/football.service.js';
import type { AuthDependencies } from '../../apps/api/src/services/auth.types.js';
import type { Role } from '../../packages/shared/src/index.js';

const MATCH_ID = '00000000-0000-4000-8000-000000000001';

const match = {
  id: MATCH_ID,
  season: '2026',
  opponent: 'Test Team',
  playedAt: '2026-12-01T12:00:00.000Z',
  status: 'FINISHED',
  goalsFor: 0,
  goalsAgainst: 2,
  revision: 1,
};

function createTestApp(roles: Role[] = ['USER']) {
  const auth: AuthDependencies = {
    verifyToken: vi.fn(async (token: string) =>
      token === 'valid-token'
        ? { firebaseUid: 'uid', email: null }
        : null,
    ),
    resolveIdentity: vi.fn(async () => ({
      id: 'a1ddca54-1ce0-48dd-a49e-ec1db0ab6692',
      email: null,
      roles,
    })),
    getAuditLogs: vi.fn(async () => []),
    grantRole: vi.fn(async () => null),
  };

  return createApp({ clientOrigin: 'http://127.0.0.1:5173', auth });
}

describe('Football API', () => {
  it('serves the public dashboard without a token', async () => {
    const response = await request(createTestApp())
      .get('/api/v2/football/dashboard');

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('rejects match updates without a token', async () => {
    const response = await request(createTestApp())
      .put(`/api/v2/football/matches/${MATCH_ID}`)
      .send(match);

    expect(response.status).toBe(401);
  });

  it('rejects match updates from regular users', async () => {
    vi.mocked(updateMatch).mockClear();

    const response = await request(createTestApp())
      .put(`/api/v2/football/matches/${MATCH_ID}`)
      .set('Authorization', 'Bearer valid-token')
      .send(match);

    expect(response.status).toBe(403);
    expect(updateMatch).not.toHaveBeenCalled();
  });

  it('allows moderators to update matches', async () => {
    const response = await request(createTestApp(['USER', 'MODERATOR']))
      .put(`/api/v2/football/matches/${MATCH_ID}`)
      .set('Authorization', 'Bearer valid-token')
      .send(match);

    expect(response.status).toBe(200);
    expect(updateMatch).toHaveBeenCalledWith(match);
  });

  it('rejects a body ID that differs from the path ID', async () => {
    const response = await request(createTestApp(['ADMIN']))
      .put('/api/v2/football/matches/00000000-0000-4000-8000-000000000002')
      .set('Authorization', 'Bearer valid-token')
      .send(match);

    expect(response.status).toBe(400);
  });

  it('rejects a finished match without scores', async () => {
    const response = await request(createTestApp(['ADMIN']))
      .put(`/api/v2/football/matches/${MATCH_ID}`)
      .set('Authorization', 'Bearer valid-token')
      .send({ ...match, goalsFor: null });

    expect(response.status).toBe(400);
  });

  it('rejects duplicate standings positions', async () => {
    vi.mocked(updateStandings).mockClear();

    const response = await request(createTestApp(['ADMIN']))
      .put('/api/v2/football/standings')
      .set('Authorization', 'Bearer valid-token')
      .send({
        season: '2026',
        revision: 1,
        updatedAt: '2026-12-18T00:00:00.000Z',
        expectedTeams: 2,
        rows: [
          { teamId: 'a', teamName: 'A', position: 1, played: 1, points: 3 },
          { teamId: 'b', teamName: 'B', position: 1, played: 1, points: 0 },
        ],
      });

    expect(response.status).toBe(400);
    expect(updateStandings).not.toHaveBeenCalled();
  });
});
