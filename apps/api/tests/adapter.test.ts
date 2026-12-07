import { describe, it, expect } from 'vitest';
import nock from 'nock';
import { SearXNGAdapter } from '../src/providers/SearXNGAdapter';

const BASE_URL = 'http://localhost:8080';

// Use short timeouts so timeout tests don't slow down the suite
const adapter = new SearXNGAdapter(BASE_URL, 200);

describe('SearXNGAdapter.healthCheck', () => {
  it('returns reachable when SearXNG responds', async () => {
    nock(BASE_URL).get('/').reply(200);
    const result = await adapter.healthCheck();
    expect(result.reachable).toBe(true);
    expect(typeof result.latency_ms).toBe('number');
  });

  it('returns unreachable on connection error', async () => {
    nock(BASE_URL).get('/').replyWithError('ECONNREFUSED');
    const result = await adapter.healthCheck();
    expect(result.reachable).toBe(false);
    expect(result.latency_ms).toBeNull();
  });

  it('returns unreachable on timeout', async () => {
    nock(BASE_URL).get('/').delayConnection(500).reply(200);
    const result = await adapter.healthCheck();
    expect(result.reachable).toBe(false);
  });
});

describe('SearXNGAdapter.search', () => {
  it('normalises a full result correctly', async () => {
    nock(BASE_URL)
      .get('/search')
      .query(true)
      .reply(200, {
        results: [
          {
            url: 'https://example.com/',
            title: 'Example',
            content: 'An example website.',
            engine: 'duckduckgo',
            score: 0.9,
            category: 'general',
            publishedDate: '2024-01-01T00:00:00Z',
          },
        ],
        suggestions: ['example domain'],
        answers: [],
        infoboxes: [],
      });

    const response = await adapter.search({ q: 'example', page: 1, category: 'general', safe: 1 });

    expect(response.results).toHaveLength(1);
    expect(response.results[0].url).toBe('https://example.com/');
    expect(response.results[0].title).toBe('Example');
    expect(response.results[0].published_date).toBe('2024-01-01T00:00:00Z');
    expect(response.suggestions).toContain('example domain');
    expect(response.cached).toBe(false);
    expect(response.infoboxes).toEqual([]);
  });

  it('deduplicates by normalised URL (trailing slash)', async () => {
    nock(BASE_URL)
      .get('/search')
      .query(true)
      .reply(200, {
        results: [
          { url: 'https://example.com/', title: 'Example A', engine: 'duckduckgo' },
          { url: 'https://example.com/', title: 'Example B', engine: 'bing' },
        ],
        suggestions: [],
        answers: [],
        infoboxes: [],
      });

    const response = await adapter.search({ q: 'example', page: 1, category: 'general', safe: 1 });

    expect(response.results).toHaveLength(1);
  });

  it('drops results missing url or title', async () => {
    nock(BASE_URL)
      .get('/search')
      .query(true)
      .reply(200, {
        results: [
          { title: 'No URL' },
          { url: 'https://example.com/' },
          { url: 'https://valid.com/', title: 'Valid' },
        ],
        suggestions: [],
        answers: [],
        infoboxes: [],
      });

    const response = await adapter.search({ q: 'test', page: 1, category: 'general', safe: 1 });

    expect(response.results).toHaveLength(1);
    expect(response.results[0].url).toBe('https://valid.com/');
  });

  it('limits suggestions to maxSuggestions', async () => {
    const many = Array.from({ length: 20 }, (_, i) => `suggestion ${i}`);
    nock(BASE_URL)
      .get('/search')
      .query(true)
      .reply(200, { results: [], suggestions: many, answers: [], infoboxes: [] });

    const response = await adapter.search({ q: 'test', page: 1, category: 'general', safe: 1 });

    expect(response.suggestions.length).toBeLessThanOrEqual(10);
  });

  // ---- Image metadata ----

  it('maps img_src and thumbnail_src for image results', async () => {
    nock(BASE_URL)
      .get('/search')
      .query(true)
      .reply(200, {
        results: [
          {
            url: 'https://example.com/photo',
            title: 'A Photo',
            engine: 'google images',
            category: 'images',
            img_src: 'https://example.com/photo.jpg',
            thumbnail_src: 'https://example.com/thumb.jpg',
          },
        ],
        suggestions: [],
        answers: [],
        infoboxes: [],
      });

    const response = await adapter.search({ q: 'photo', page: 1, category: 'images', safe: 1 });

    expect(response.results[0].img_src).toBe('https://example.com/photo.jpg');
    expect(response.results[0].thumbnail_src).toBe('https://example.com/thumb.jpg');
  });

  it('sets img_src and thumbnail_src to null for non-image results', async () => {
    nock(BASE_URL)
      .get('/search')
      .query(true)
      .reply(200, {
        results: [{ url: 'https://example.com/', title: 'Example', engine: 'duckduckgo', category: 'general' }],
        suggestions: [],
        answers: [],
        infoboxes: [],
      });

    const response = await adapter.search({ q: 'test', page: 1, category: 'general', safe: 1 });

    expect(response.results[0].img_src).toBeNull();
    expect(response.results[0].thumbnail_src).toBeNull();
  });

  it('rejects img_src with non-http protocol', async () => {
    nock(BASE_URL)
      .get('/search')
      .query(true)
      .reply(200, {
        results: [
          {
            url: 'https://example.com/photo',
            title: 'Bad img',
            engine: 'google images',
            category: 'images',
            img_src: 'data:image/png;base64,abc',
            thumbnail_src: 'javascript:void(0)',
          },
        ],
        suggestions: [],
        answers: [],
        infoboxes: [],
      });

    const response = await adapter.search({ q: 'test', page: 1, category: 'images', safe: 1 });

    expect(response.results[0].img_src).toBeNull();
    expect(response.results[0].thumbnail_src).toBeNull();
  });

  it('handles missing img_src gracefully', async () => {
    nock(BASE_URL)
      .get('/search')
      .query(true)
      .reply(200, {
        results: [
          { url: 'https://example.com/photo', title: 'No thumb', engine: 'google images', category: 'images' },
        ],
        suggestions: [],
        answers: [],
        infoboxes: [],
      });

    const response = await adapter.search({ q: 'photo', page: 1, category: 'images', safe: 1 });

    expect(response.results[0].img_src).toBeNull();
    expect(response.results[0].thumbnail_src).toBeNull();
  });

  // ---- Video metadata ----

  it('maps thumbnail and duration for video results', async () => {
    nock(BASE_URL)
      .get('/search')
      .query(true)
      .reply(200, {
        results: [
          {
            url: 'https://youtube.com/watch?v=abc',
            title: 'A Video',
            engine: 'youtube',
            category: 'videos',
            thumbnail: 'https://i.ytimg.com/vi/abc/mqdefault.jpg',
            length: '10:32',
          },
        ],
        suggestions: [],
        answers: [],
        infoboxes: [],
      });

    const response = await adapter.search({ q: 'video', page: 1, category: 'videos', safe: 1 });

    expect(response.results[0].thumbnail).toBe('https://i.ytimg.com/vi/abc/mqdefault.jpg');
    expect(response.results[0].duration).toBe('10:32');
  });

  it('sets thumbnail and duration to null for non-video results', async () => {
    nock(BASE_URL)
      .get('/search')
      .query(true)
      .reply(200, {
        results: [{ url: 'https://example.com/', title: 'Example', engine: 'duckduckgo', category: 'general' }],
        suggestions: [],
        answers: [],
        infoboxes: [],
      });

    const response = await adapter.search({ q: 'test', page: 1, category: 'general', safe: 1 });

    expect(response.results[0].thumbnail).toBeNull();
    expect(response.results[0].duration).toBeNull();
  });

  it('handles missing video thumbnail gracefully', async () => {
    nock(BASE_URL)
      .get('/search')
      .query(true)
      .reply(200, {
        results: [
          { url: 'https://youtube.com/watch?v=xyz', title: 'No thumb video', engine: 'youtube', category: 'videos' },
        ],
        suggestions: [],
        answers: [],
        infoboxes: [],
      });

    const response = await adapter.search({ q: 'video', page: 1, category: 'videos', safe: 1 });

    expect(response.results[0].thumbnail).toBeNull();
    expect(response.results[0].duration).toBeNull();
  });

  // ---- time_range ----

  it('passes time_range to SearXNG when provided', async () => {
    const scope = nock(BASE_URL)
      .get('/search')
      .query((q) => q['time_range'] === 'week')
      .reply(200, { results: [], suggestions: [], answers: [], infoboxes: [] });

    await adapter.search({ q: 'news', page: 1, category: 'news', safe: 1, time_range: 'week' });

    expect(scope.isDone()).toBe(true);
  });

  it('omits time_range from request when not provided', async () => {
    const scope = nock(BASE_URL)
      .get('/search')
      .query((q) => !('time_range' in q))
      .reply(200, { results: [], suggestions: [], answers: [], infoboxes: [] });

    await adapter.search({ q: 'news', page: 1, category: 'news', safe: 1 });

    expect(scope.isDone()).toBe(true);
  });

  // ---- Infoboxes ----

  it('normalises infoboxes from the response', async () => {
    nock(BASE_URL)
      .get('/search')
      .query(true)
      .reply(200, {
        results: [],
        suggestions: [],
        answers: [],
        infoboxes: [
          {
            infobox: 'TypeScript',
            content: 'A typed superset of JavaScript.',
            img_src: 'https://example.com/ts.png',
            urls: [{ title: 'Official site', url: 'https://www.typescriptlang.org/' }],
            attributes: [{ label: 'Created by', value: 'Microsoft' }],
          },
        ],
      });

    const response = await adapter.search({ q: 'typescript', page: 1, category: 'general', safe: 1 });

    expect(response.infoboxes).toHaveLength(1);
    expect(response.infoboxes[0].infobox).toBe('TypeScript');
    expect(response.infoboxes[0].content).toBe('A typed superset of JavaScript.');
    expect(response.infoboxes[0].img_src).toBe('https://example.com/ts.png');
    expect(response.infoboxes[0].urls[0].title).toBe('Official site');
    expect(response.infoboxes[0].attributes[0].label).toBe('Created by');
  });

  it('drops infobox urls with non-http protocols', async () => {
    nock(BASE_URL)
      .get('/search')
      .query(true)
      .reply(200, {
        results: [],
        suggestions: [],
        answers: [],
        infoboxes: [
          {
            infobox: 'Test',
            urls: [
              { title: 'Bad', url: 'javascript:alert(1)' },
              { title: 'Good', url: 'https://example.com' },
            ],
          },
        ],
      });

    const response = await adapter.search({ q: 'test', page: 1, category: 'general', safe: 1 });

    expect(response.infoboxes[0].urls).toHaveLength(1);
    expect(response.infoboxes[0].urls[0].url).toBe('https://example.com');
  });
});

describe('SearXNGAdapter — Basic Auth (SEARXNG_API_KEY)', () => {
  const API_KEY = 'test-secret-key';
  const expectedAuth = 'Basic ' + Buffer.from(`api:${API_KEY}`).toString('base64');
  const authedAdapter = new SearXNGAdapter(BASE_URL, 200, API_KEY);
  const unauthAdapter = new SearXNGAdapter(BASE_URL, 200, '');

  it('sends Authorization header on /search when API key is set', async () => {
    nock(BASE_URL)
      .matchHeader('authorization', expectedAuth)
      .get('/search')
      .query(true)
      .reply(200, { results: [], suggestions: [], answers: [], infoboxes: [] });

    const res = await authedAdapter.search({ q: 'test', page: 1, category: 'general', safe: 1 });
    expect(res.results).toEqual([]);
  });

  it('sends Authorization header on /autocompleter when API key is set', async () => {
    nock(BASE_URL)
      .matchHeader('authorization', expectedAuth)
      .get('/autocompleter')
      .query(true)
      .reply(200, ['typescript', 'typedoc']);

    const suggestions = await authedAdapter.suggestions('type');
    expect(suggestions).toContain('typescript');
  });

  it('sends Authorization header on health check when API key is set', async () => {
    nock(BASE_URL)
      .matchHeader('authorization', expectedAuth)
      .get('/')
      .reply(200);

    const result = await authedAdapter.healthCheck();
    expect(result.reachable).toBe(true);
  });

  it('does not send Authorization header when no API key is configured', async () => {
    // matchHeader returns false when header is absent (val is undefined), causing nock
    // to reject the interceptor if auth IS present — so reaching .reply proves no auth.
    nock(BASE_URL)
      .matchHeader('authorization', (val: string | undefined) => !val)
      .get('/search')
      .query(true)
      .reply(200, { results: [], suggestions: [], answers: [], infoboxes: [] });

    const res = await unauthAdapter.search({ q: 'test', page: 1, category: 'general', safe: 1 });
    expect(res.results).toEqual([]);
  });

  it('returns 401 error body when SearXNG gateway rejects credentials', async () => {
    nock(BASE_URL).get('/search').query(true).reply(401, 'Unauthorized');

    // 401 is < 500, so it falls through to the 502 INVALID_PROVIDER_RESPONSE path
    await expect(
      authedAdapter.search({ q: 'test', page: 1, category: 'general', safe: 1 }),
    ).rejects.toThrow();
  });
});

describe('SearXNGAdapter.suggestions', () => {
  it('parses DuckDuckGo OpenSearch format', async () => {
    nock(BASE_URL)
      .get('/autocompleter')
      .query({ q: 'type' })
      .reply(200, ['type', ['typescript', 'typeof', 'typedarray']]);

    const suggestions = await adapter.suggestions('type');

    expect(suggestions).toContain('typescript');
    expect(suggestions).toContain('typeof');
  });

  it('parses flat array format', async () => {
    nock(BASE_URL)
      .get('/autocompleter')
      .query(true)
      .reply(200, ['typescript', 'typeof']);

    const suggestions = await adapter.suggestions('type');

    expect(suggestions).toContain('typescript');
  });

  it('returns empty array for unexpected response shape', async () => {
    nock(BASE_URL).get('/autocompleter').query(true).reply(200, { unexpected: true });

    const suggestions = await adapter.suggestions('type');

    expect(suggestions).toEqual([]);
  });
});
