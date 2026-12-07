import { describe, it, expect } from 'vitest';
import request from 'supertest';
import nock from 'nock';
import app from '../src/app';

const SEARXNG = 'http://localhost:8080';

const mockResult = {
  url: 'https://www.typescriptlang.org/',
  title: 'TypeScript: Typed JavaScript at Any Scale',
  content: 'TypeScript is JavaScript with syntax for types.',
  engine: 'duckduckgo',
  score: 0.95,
  category: 'general',
  publishedDate: null,
};

const mockSearXNGResponse = {
  query: 'typescript',
  number_of_results: 1,
  results: [mockResult],
  suggestions: ['typescript tutorial', 'typescript vs javascript'],
  answers: [],
};

describe('GET /api/search', () => {
  it('returns 200 with normalized results for a valid query', async () => {
    nock(SEARXNG).get('/search').query(true).reply(200, mockSearXNGResponse);

    const res = await request(app).get('/api/search?q=typescript');

    expect(res.status).toBe(200);
    expect(res.body.query).toBe('typescript');
    expect(res.body.page).toBe(1);
    expect(res.body.category).toBe('general');
    expect(Array.isArray(res.body.results)).toBe(true);
    expect(res.body.results).toHaveLength(1);
    expect(res.body.results[0].title).toBe('TypeScript: Typed JavaScript at Any Scale');
    expect(res.body.results[0].url).toBe('https://www.typescriptlang.org/');
    expect(res.body.cached).toBe(false);
    expect(res.body.source).toBe('searxng');
  });

  it('passes page number to SearXNG', async () => {
    nock(SEARXNG)
      .get('/search')
      .query((q) => q['pageno'] === '2')
      .reply(200, { ...mockSearXNGResponse, results: [] });

    const res = await request(app).get('/api/search?q=typescript&page=2');

    expect(res.status).toBe(200);
    expect(res.body.page).toBe(2);
  });

  it('passes category to SearXNG', async () => {
    nock(SEARXNG)
      .get('/search')
      .query((q) => q['categories'] === 'news')
      .reply(200, { ...mockSearXNGResponse, results: [] });

    const res = await request(app).get('/api/search?q=typescript&category=news');

    expect(res.status).toBe(200);
    expect(res.body.category).toBe('news');
  });

  it('passes safe search value to SearXNG', async () => {
    nock(SEARXNG)
      .get('/search')
      .query((q) => q['safesearch'] === '0')
      .reply(200, { ...mockSearXNGResponse, results: [] });

    const res = await request(app).get('/api/search?q=typescript&safe=0');

    expect(res.status).toBe(200);
  });

  it('deduplicates results with the same normalised URL', async () => {
    const duplicate = {
      ...mockResult,
      title: 'TypeScript Official',
      engine: 'bing',
      score: 0.8,
    };
    nock(SEARXNG)
      .get('/search')
      .query(true)
      .reply(200, { ...mockSearXNGResponse, results: [mockResult, duplicate] });

    const res = await request(app).get('/api/search?q=typescript');

    expect(res.status).toBe(200);
    expect(res.body.results).toHaveLength(1);
  });

  it('handles results with missing optional fields', async () => {
    const minimal = { url: 'https://example.com/', title: 'Example' };
    nock(SEARXNG)
      .get('/search')
      .query(true)
      .reply(200, { ...mockSearXNGResponse, results: [minimal] });

    const res = await request(app).get('/api/search?q=example');

    expect(res.status).toBe(200);
    expect(res.body.results).toHaveLength(1);
    expect(res.body.results[0].content).toBe('');
    expect(res.body.results[0].engine).toBe('unknown');
    expect(res.body.results[0].score).toBeNull();
    expect(res.body.results[0].published_date).toBeNull();
  });

  it('drops results without url or title', async () => {
    const invalid = [
      { title: 'No URL' },
      { url: 'https://example.com/' },
      mockResult,
    ];
    nock(SEARXNG)
      .get('/search')
      .query(true)
      .reply(200, { ...mockSearXNGResponse, results: invalid });

    const res = await request(app).get('/api/search?q=test');

    expect(res.status).toBe(200);
    expect(res.body.results).toHaveLength(1);
  });

  it('returns empty results array when SearXNG has no results', async () => {
    nock(SEARXNG)
      .get('/search')
      .query(true)
      .reply(200, { query: 'noresults', results: [], suggestions: [], answers: [] });

    const res = await request(app).get('/api/search?q=noresults');

    expect(res.status).toBe(200);
    expect(res.body.results).toHaveLength(0);
  });

  it('returns 503 when SearXNG is unreachable', async () => {
    nock(SEARXNG).get('/search').query(true).replyWithError('Connection refused');

    const res = await request(app).get('/api/search?q=typescript');

    expect(res.status).toBe(503);
    expect(res.body.error).toBe('SEARCH_PROVIDER_UNAVAILABLE');
  });

  it('returns 503 when SearXNG returns a 500 error', async () => {
    nock(SEARXNG).get('/search').query(true).reply(500, 'Internal Server Error');

    const res = await request(app).get('/api/search?q=typescript');

    expect(res.status).toBe(503);
    expect(res.body.error).toBe('SEARCH_PROVIDER_ERROR');
  });

  it('does not expose stack traces in error responses', async () => {
    nock(SEARXNG).get('/search').query(true).replyWithError('Connection refused');

    const res = await request(app).get('/api/search?q=test');

    expect(res.body).not.toHaveProperty('stack');
    expect(JSON.stringify(res.body)).not.toContain('at Object');
  });
});
