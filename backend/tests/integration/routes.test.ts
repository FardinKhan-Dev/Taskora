process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test-access-secret-1234567890';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret-1234567890';

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { FastifyInstance } from 'fastify';

const { buildTestApp } = await import('../helpers/buildTestApp');

describe('Backend API Integration Tests (fastify.inject)', () => {
  let app: FastifyInstance;

  before(async () => {
    app = await buildTestApp();
  });

  after(async () => {
    await app.close();
  });

  it('GET /health returns 200 ok', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/health',
    });

    assert.equal(res.statusCode, 200);
    const body = res.json();
    assert.equal(body.status, 'ok');
    assert.ok(body.timestamp);
  });

  it('allows local LAN origin in CORS preflight during non-production', async () => {
    const res = await app.inject({
      method: 'OPTIONS',
      url: '/health',
      headers: {
        origin: 'http://10.48.118.35:5173',
        'access-control-request-method': 'POST',
      },
    });

    assert.equal(res.statusCode, 204);
    assert.equal(res.headers['access-control-allow-origin'], 'http://10.48.118.35:5173');
    assert.equal(res.headers['access-control-allow-credentials'], 'true');
  });

  it('rejects protected routes without JWT cookie (401)', async () => {
    const protectedEndpoints = [
      { method: 'GET' as const, url: '/api/v2/users/user' },
      { method: 'GET' as const, url: '/api/v2/tasks/alltasks' },
      { method: 'GET' as const, url: '/api/v2/projects' },
      { method: 'GET' as const, url: '/api/v2/team-members' },
      { method: 'GET' as const, url: '/api/v2/team-members/invites' },
      { method: 'GET' as const, url: '/api/v2/team-members/joined' },
      { method: 'DELETE' as const, url: '/api/v2/users/delete-account' },
    ];

    for (const ep of protectedEndpoints) {
      const res = await app.inject({ method: ep.method, url: ep.url });
      assert.equal(res.statusCode, 401, `Expected 401 for ${ep.method} ${ep.url}`);
    }
  });

  it('validates login payload via Zod schema (400 on invalid email)', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/login',
      payload: {
        email: 'not-an-email',
        password: '',
      },
    });

    assert.equal(res.statusCode, 400);
  });

  it('validates register payload via Zod schema (400 on short password)', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/register',
      payload: {
        name: 'Test User',
        email: 'test@example.com',
        password: '123',
      },
    });

    assert.equal(res.statusCode, 400);
  });

  it('returns 401 when refreshToken is called without cookie', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v2/auth/refresh',
    });

    assert.equal(res.statusCode, 401);
  });
});
