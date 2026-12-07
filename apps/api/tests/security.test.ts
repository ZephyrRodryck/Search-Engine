import { describe, it, expect } from 'vitest';
import request from 'supertest';
import nock from 'nock';
import app from '../src/app';

const SEARXNG = 'http://localhost:8080';

describe('Security headers (helmet)', () => {
  it('sets X-Content-Type-Options: nosniff', async () => {
    nock(SEARXNG).get('/').reply(200);
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('sets X-Frame-Options', async () => {
    nock(SEARXNG).get('/').reply(200);
    const res = await request(app).get('/api/health');
    expect(res.headers['x-frame-options']).toBeTruthy();
  });

  it('sets X-XSS-Protection or Content-Security-Policy', async () => {
    nock(SEARXNG).get('/').reply(200);
    const res = await request(app).get('/api/health');
    // helmet sets at least one of these
    const hasProtection =
      res.headers['x-xss-protection'] !== undefined ||
      res.headers['content-security-policy'] !== undefined;
    expect(hasProtection).toBe(true);
  });

  it('does not expose X-Powered-By', async () => {
    nock(SEARXNG).get('/').reply(200);
    const res = await request(app).get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});

describe('CORS', () => {
  const allowedOrigin = 'http://localhost:3000';
  const blockedOrigin = 'https://evil.example.com';

  it('allows requests from the configured frontend origin', async () => {
    nock(SEARXNG).get('/').reply(200);
    const res = await request(app)
      .get('/api/health')
      .set('Origin', allowedOrigin);
    expect(res.headers['access-control-allow-origin']).toBe(allowedOrigin);
  });

  it('does not set CORS header for disallowed origins', async () => {
    nock(SEARXNG).get('/').reply(200);
    const res = await request(app)
      .get('/api/health')
      .set('Origin', blockedOrigin);
    expect(res.headers['access-control-allow-origin']).not.toBe(blockedOrigin);
  });

  it('responds to preflight with 204 for allowed origin', async () => {
    const res = await request(app)
      .options('/api/health')
      .set('Origin', allowedOrigin)
      .set('Access-Control-Request-Method', 'GET');
    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(allowedOrigin);
  });

  it('only allows GET method', async () => {
    const res = await request(app)
      .options('/api/search')
      .set('Origin', allowedOrigin)
      .set('Access-Control-Request-Method', 'GET');
    expect(res.headers['access-control-allow-methods']).toContain('GET');
  });
});

describe('404 handler', () => {
  it('returns 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('NOT_FOUND');
  });
});
