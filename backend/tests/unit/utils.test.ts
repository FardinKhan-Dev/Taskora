process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test-access-secret-1234567890';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret-1234567890';

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isOriginAllowed } from '../../src/utils/cors';
import { sanitizeObject } from '../../src/utils/sanitize';
import { renderTemplate } from '../../src/utils/templateUtil';
import { signAccessToken, verifyToken } from '../../src/services/jwtService';

describe('Backend Utility Unit Tests', () => {
  it('isOriginAllowed permits localhost and LAN IPs in non-production', () => {
    assert.equal(isOriginAllowed(undefined), true);
    assert.equal(isOriginAllowed('http://localhost:5173'), true);
    assert.equal(isOriginAllowed('http://10.48.118.35:5173'), true);
    assert.equal(isOriginAllowed('http://192.168.1.25:5173'), true);
    assert.equal(isOriginAllowed('https://evil-site.example.com'), false);
  });

  it('sanitizeObject strips XSS script tags from nested objects', () => {
    const dirty = {
      name: '<script>alert(1)</script>Alice',
      nested: { bio: '<img src=x onerror=alert(1)>Developer' },
    };
    const clean = sanitizeObject(dirty);
    assert.equal(clean.name, 'Alice');
    assert.equal(clean.nested.bio, 'Developer');
  });

  it('renderTemplate renders Taskora branding and blocks path traversal', async () => {
    const html = await renderTemplate('verificationEmail.hbs', {
      userName: 'Fardin',
      verificationUrl: 'http://localhost:5173/verifyEmail/abc123',
    });

    assert.ok(html.includes('Taskora'));
    assert.ok(html.includes('Plan Smart with AI.'));
    assert.ok(html.includes('Fardin'));
    assert.ok(html.includes('http://localhost:5173/verifyEmail/abc123'));

    await assert.rejects(
      () => renderTemplate('../../.env', {}),
      /Invalid email template requested/
    );
  });

  it('jwtService signs and verifies access tokens cleanly', () => {
    const token = signAccessToken('507f1f77bcf86cd799439011');
    const decoded = verifyToken(token, 'access') as { id: string };
    assert.equal(decoded.id, '507f1f77bcf86cd799439011');
  });
});
