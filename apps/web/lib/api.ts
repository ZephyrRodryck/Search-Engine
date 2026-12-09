import type { SearchParams, SearchResponse, SuggestionsResponse, HealthResponse } from '@/types/api'

/**
 * Server Components use API_URL (internal Docker/private URL, never sent to browsers).
 * Client Components use NEXT_PUBLIC_API_URL (the public-facing backend URL).
 * When only NEXT_PUBLIC_API_URL is set, both sides use the same value (Render/local dev).
 */
function getBaseUrl(): string {
  if (typeof window === 'undefined') {
    // Server-side: prefer private API_URL, fall back to public one
    return process.env['API_URL'] ?? process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3001'
  }
  // Client-side: must use the public URL
  return process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:3001'
}

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  let res!: Response
  try {
    res = await fetch(`${getBaseUrl()}${path}`, { ...init, headers: { 'Content-Type': 'application/json' } })
  } catch {
    throw new ApiError('SEARCH_PROVIDER_UNAVAILABLE', 'Search provider is unavailable', 503)
  }
  if (!res.ok) {
    // 502/503 from Render's load balancer (sleeping service) is non-JSON; treat as unavailable
    let code = res.status === 502 || res.status === 503 ? 'SEARCH_PROVIDER_UNAVAILABLE' : 'UNKNOWN_ERROR'
    let message = `HTTP ${res.status}`
    try {
      const body = (await res.json()) as { error?: string; message?: string }
      code = body.error ?? code
      message = body.message ?? message
    } catch {
      // non-JSON error body — keep defaults
    }
    throw new ApiError(code, message, res.status)
  }
  return res.json() as Promise<T>
}

export function search(params: SearchParams, signal?: AbortSignal): Promise<SearchResponse> {
  const qs = new URLSearchParams({ q: params.q })
  if (params.page !== undefined) qs.set('page', String(params.page))
  if (params.category) qs.set('category', params.category)
  if (params.safe !== undefined) qs.set('safe', String(params.safe))
  if (params.time_range) qs.set('time_range', params.time_range)
  return apiFetch<SearchResponse>(`/api/search?${qs}`, { signal })
}

export function suggestions(q: string, signal?: AbortSignal): Promise<SuggestionsResponse> {
  return apiFetch<SuggestionsResponse>(`/api/suggestions?q=${encodeURIComponent(q)}`, { signal })
}

export function health(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>('/api/health')
}
