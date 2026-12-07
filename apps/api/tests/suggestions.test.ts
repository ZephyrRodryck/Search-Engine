import { describe, it, expect } from 'vitest';
import request from 'supertest';
import nock from 'nock';
import app from '../src/app';

const SEARXNG = 'http://localhost:8080';

describe('GET /api/suggestions', () => {
  it('returns suggestions for a valid query (DuckDuckGo format)', async () => {
    nock(SEARXNG)
      .get('/autocompleter')
      .query({ q: 'typesc' })
      .reply(200, ['typesc', ['typescript', 'typescript tutorial', 'typescript vs javascript']]);

    const res = await request(app).get('/api/suggestions?q=typesc');

    expect(res.status).toBe(200);
    expect(res.body.query).toBe('typesc');
    expect(Array.isArray(res.body.suggestions)).toBe(true);
    expect(res.body.suggestions).toContain('typescript');
  });

  it('handles flat array format from autocompleter', async () => {
    nock(SEARXNG)
      .get('/autocompleter')
      .query(true)
      .reply(200, ['typescript', 'typescript tutorial']);

    const res = await request(app).get('/api/suggestions?q=type');

    expect(res.status).toBe(200);
    expect(res.body.suggestions).toContain('typescript');
  });

  it('returns empty suggestions when autocompleter fails', async () => {
    nock(SEARXNG).get('/autocompleter').query(true).replyWithError('Connection refused');

    const res = await request(app).get('/api/suggestions?q=typescript');

    expect(res.status).toBe(200);
    expect(res.body.suggestions).toEqual([]);
  });

  it('returns empty suggestions when autocompleter returns non-array', async () => {
    nock(SEARXNG).get('/autocompleter').query(true).reply(200, { unexpected: 'format' });

    const res = await request(app).get('/api/suggestions?q=typescript');

    expect(res.status).toBe(200);
    expect(res.body.suggestions).toEqual([]);
  });

  it('limits suggestions to 10', async () => {
    const many = Array.from({ length: 20 }, (_, i) => `suggestion ${i}`);
    nock(SEARXNG).get('/autocompleter').query(true).reply(200, ['q', many]);

    const res = await request(app).get('/api/suggestions?q=test');

    expect(res.status).toBe(200);
    expect(res.body.suggestions.length).toBeLessThanOrEqual(10);
  });

  it('returns 400 for a missing query', async () => {
    const res = await request(app).get('/api/suggestions');

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('VALIDATION_ERROR');
  });
});
