import { describe, it, expect } from 'vitest';
import request from 'supertest';
import nock from 'nock';
import app from '../src/app';

const SEARXNG = 'http://localhost:8080';

describe('GET /api/health', () => {
  it('returns 200 with ok status when SearXNG is reachable', async () => {
    nock(SEARXNG).get('/').reply(200, '<html>SearXNG</html>');

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.searxng).toBe('reachable');
    expect(typeof res.body.latency_ms).toBe('number');
    expect(res.body.latency_ms).toBeGreaterThanOrEqual(0);
    expect(res.body.version).toBe('1.0.0');
  });

  it('returns 200 with degraded status when SearXNG is unreachable', async () => {
    nock(SEARXNG).get('/').replyWithError('Connection refused');

    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('degraded');
    expect(res.body.searxng).toBe('unreachable');
    expect(res.body.latency_ms).toBeNull();
    expect(res.body.version).toBe('1.0.0');
  });

  it('returns 200 with degraded status when SearXNG returns 500', async () => {
    // validateStatus: status < 500, so a 500 from SearXNG itself is treated as an error
    nock(SEARXNG).get('/').reply(500, 'Internal Server Error');

    const res = await request(app).get('/api/health');

    // SearXNG returning 500 means it's up but broken — health check catches the axios error
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('degraded');
  });

  it('does not expose internal URLs or secrets in the response', async () => {
    nock(SEARXNG).get('/').reply(200);

    const res = await request(app).get('/api/health');

    const body = JSON.stringify(res.body);
    expect(body).not.toContain('localhost:8080');
    expect(body).not.toContain('SEARXNG_SECRET');
  });
});
