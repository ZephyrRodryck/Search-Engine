import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { search, suggestions, health, ApiError } from '@/lib/api'

const BASE = 'http://localhost:3001'

function mockFetch(data: unknown, status = 200) {
  return vi.spyOn(global, 'fetch').mockResolvedValueOnce({
    ok: status < 400,
    status,
    json: () => Promise.resolve(data),
  } as Response)
}

beforeEach(() => {
  process.env['NEXT_PUBLIC_API_URL'] = BASE
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('search()', () => {
  it('calls correct URL and returns data', async () => {
    const payload = { query: 'test', page: 1, category: 'general', results: [], suggestions: [], answers: [], infoboxes: [], source: 'searxng', cached: false }
    const spy = mockFetch(payload)
    const result = await search({ q: 'test' })
    expect(result.query).toBe('test')
    expect(spy).toHaveBeenCalledWith(
      expect.stringContaining('/api/search?'),
      expect.any(Object),
    )
  })

  it('includes page and category in query string', async () => {
    const payload = { query: 'ts', page: 2, category: 'news', results: [], suggestions: [], answers: [], infoboxes: [], source: 'searxng', cached: false }
    const spy = mockFetch(payload)
    await search({ q: 'ts', page: 2, category: 'news' })
    const url = (spy.mock.calls[0] as [string, ...unknown[]])[0]
    expect(url).toContain('page=2')
    expect(url).toContain('category=news')
  })

  it('includes time_range in query string when provided', async () => {
    const payload = { query: 'ts', page: 1, category: 'general', results: [], suggestions: [], answers: [], infoboxes: [], source: 'searxng', cached: false }
    const spy = mockFetch(payload)
    await search({ q: 'ts', time_range: 'week' })
    const url = (spy.mock.calls[0] as [string, ...unknown[]])[0]
    expect(url).toContain('time_range=week')
  })

  it('throws ApiError on non-OK response', async () => {
    mockFetch({ error: 'SEARCH_PROVIDER_UNAVAILABLE', message: 'unavailable', status: 503 }, 503)
    await expect(search({ q: 'test' })).rejects.toBeInstanceOf(ApiError)
  })

  it('throws ApiError with correct code', async () => {
    mockFetch({ error: 'VALIDATION_ERROR', message: 'bad', status: 400 }, 400)
    try {
      await search({ q: '' })
    } catch (err) {
      expect(err instanceof ApiError && err.code).toBe('VALIDATION_ERROR')
    }
  })
})

describe('suggestions()', () => {
  it('returns suggestion list', async () => {
    mockFetch({ query: 'ty', suggestions: ['typescript', 'typescript tutorial'] })
    const res = await suggestions('ty')
    expect(res.suggestions).toContain('typescript')
  })
})

describe('health()', () => {
  it('returns health data', async () => {
    mockFetch({ status: 'ok', searxng: 'reachable', latency_ms: 10, version: '1.0.0' })
    const res = await health()
    expect(res.status).toBe('ok')
  })
})
