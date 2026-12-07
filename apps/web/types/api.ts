export type SearchCategory = 'general' | 'images' | 'videos' | 'news' | 'map' | 'science'
export type TimeRange = '' | 'day' | 'week' | 'month' | 'year'

export const CATEGORIES: SearchCategory[] = ['general', 'images', 'videos', 'news', 'map', 'science']

export interface SearchResult {
  title: string
  url: string
  content: string
  engine: string
  score: number | null
  category: string
  published_date: string | null
  // Image-specific (null for non-image results)
  img_src: string | null
  thumbnail_src: string | null
  // Video-specific (null for non-video results)
  thumbnail: string | null
  duration: string | null
}

export interface Infobox {
  infobox: string
  content: string | null
  img_src: string | null
  urls: Array<{ title: string; url: string }>
  attributes: Array<{ label: string; value: string }>
}

export interface SearchResponse {
  query: string
  page: number
  category: string
  results: SearchResult[]
  suggestions: string[]
  answers: string[]
  infoboxes: Infobox[]
  source: string
  cached: boolean
}

export interface SuggestionsResponse {
  query: string
  suggestions: string[]
}

export interface HealthResponse {
  status: 'ok' | 'degraded'
  searxng: 'reachable' | 'unreachable'
  latency_ms: number | null
  version: string
}

export interface ApiError {
  error: string
  message: string
  status: number
}

export interface SearchParams {
  q: string
  page?: number
  category?: SearchCategory
  safe?: 0 | 1 | 2
  time_range?: TimeRange
}
