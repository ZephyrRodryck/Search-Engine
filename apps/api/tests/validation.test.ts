import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app';

// No network calls needed — all these fail before reaching the provider

describe('Search validation', () => {
  it('returns 400 when q is missing', async () => {
    const res = await request(app).get('/api/search');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  it('returns 400 when q is empty string', async () => {
    const res = await request(app).get('/api/search?q=');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  it('returns 400 when q is whitespace only', async () => {
    const res = await request(app).get('/api/search?q=   ');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  it('returns 400 when q exceeds 500 characters', async () => {
    const longQuery = 'a'.repeat(501);
    const res = await request(app).get(`/api/search?q=${longQuery}`);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  it('accepts q exactly 500 characters', async () => {
    // We only check that validation passes (not the search result)
    // Nock is not set up so the provider call will fail — we expect 503, not 400
    const q = 'a'.repeat(500);
    const res = await request(app).get(`/api/search?q=${q}`);
    expect(res.status).not.toBe(400);
  });

  it('returns 400 for an invalid category', async () => {
    const res = await request(app).get('/api/search?q=test&category=invalid');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  it('returns 400 when page is 0', async () => {
    const res = await request(app).get('/api/search?q=test&page=0');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  it('returns 400 when page exceeds 50', async () => {
    const res = await request(app).get('/api/search?q=test&page=51');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  it('returns 400 when safe is not 0, 1, or 2', async () => {
    const res = await request(app).get('/api/search?q=test&safe=3');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  it('applies defaults for missing optional params', async () => {
    // Should not return 400 — defaults kick in. Provider will fail (503) but validation passes.
    const res = await request(app).get('/api/search?q=test');
    expect(res.status).not.toBe(400);
  });

  it('accepts valid time_range values', async () => {
    for (const tr of ['day', 'week', 'month', 'year']) {
      const res = await request(app).get(`/api/search?q=test&time_range=${tr}`);
      expect(res.status).not.toBe(400);
    }
  });

  it('returns 400 for invalid time_range', async () => {
    const res = await request(app).get('/api/search?q=test&time_range=century');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  it('error responses have a consistent shape', async () => {
    const res = await request(app).get('/api/search');
    expect(res.body).toHaveProperty('error');
    expect(res.body).toHaveProperty('message');
    expect(res.body).toHaveProperty('status');
    expect(res.body).not.toHaveProperty('stack');
  });
});

describe('Suggestions validation', () => {
  it('returns 400 when q is missing', async () => {
    const res = await request(app).get('/api/suggestions');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });

  it('returns 400 when q is whitespace only', async () => {
    const res = await request(app).get('/api/suggestions?q=   ');
    expect(res.status).toBe(400);
  });

  it('returns 400 when q exceeds 500 characters', async () => {
    const longQuery = 'a'.repeat(501);
    const res = await request(app).get(`/api/suggestions?q=${longQuery}`);
    expect(res.status).toBe(400);
  });
});
