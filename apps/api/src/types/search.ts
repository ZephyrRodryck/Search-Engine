export const VALID_CATEGORIES = ['general', 'images', 'videos', 'news', 'map', 'science'] as const;
export type SearchCategory = (typeof VALID_CATEGORIES)[number];

export const VALID_TIME_RANGES = ['', 'day', 'week', 'month', 'year'] as const;
export type TimeRange = (typeof VALID_TIME_RANGES)[number];

export interface SearchParams {
  q: string;
  page: number;
  category: SearchCategory;
  safe: 0 | 1 | 2;
  time_range?: TimeRange;
}

export interface SearchResult {
  title: string;
  url: string;
  content: string;
  engine: string;
  score: number | null;
  category: string;
  published_date: string | null;
  // Image-specific (only present when category === 'images')
  img_src: string | null;
  thumbnail_src: string | null;
  // Video-specific (only present when category === 'videos')
  thumbnail: string | null;
  duration: string | null;
}

export interface SearchResponse {
  query: string;
  page: number;
  category: string;
  results: SearchResult[];
  suggestions: string[];
  answers: string[];
  infoboxes: Infobox[];
  source: string;
  cached: boolean;
}

export interface Infobox {
  infobox: string;
  content: string | null;
  img_src: string | null;
  urls: Array<{ title: string; url: string }>;
  attributes: Array<{ label: string; value: string }>;
}

export interface HealthCheckResult {
  reachable: boolean;
  latency_ms: number | null;
}

// Raw SearXNG JSON API response shapes — fields are optional because provider output is untrusted
export interface SearXNGRawResult {
  url?: string;
  title?: string;
  content?: string;
  engine?: string;
  engines?: string[];
  score?: number;
  category?: string;
  publishedDate?: string;
  // Image fields
  img_src?: string;
  thumbnail_src?: string;
  source?: string;
  resolution?: string;
  // Video fields
  thumbnail?: string;
  length?: string;
  views?: string;
  author?: string;
}

export interface SearXNGRawInfobox {
  infobox?: string;
  content?: string;
  img_src?: string;
  urls?: Array<{ title?: string; url?: string }>;
  attributes?: Array<{ label?: string; value?: string }>;
}

export interface SearXNGRawResponse {
  query?: string;
  number_of_results?: number;
  results?: SearXNGRawResult[];
  suggestions?: unknown[];
  answers?: unknown[];
  infoboxes?: SearXNGRawInfobox[];
  unresponsive_engines?: unknown[];
}

// Validated query shapes coming out of Zod middleware
export interface ValidatedSearch {
  q: string;
  page: number;
  category: SearchCategory;
  safe: 0 | 1 | 2;
  time_range: TimeRange;
}

export interface ValidatedSuggestions {
  q: string;
}
