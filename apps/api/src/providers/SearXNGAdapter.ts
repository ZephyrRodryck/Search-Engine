import axios from 'axios';
import type { AxiosInstance } from 'axios';
import type { SearchProvider } from './SearchProvider';
import type {
  SearchParams,
  SearchResponse,
  SearchResult,
  Infobox,
  SearXNGRawResult,
  SearXNGRawInfobox,
  SearXNGRawResponse,
  HealthCheckResult,
} from '../types/search';
import { config } from '../config';

function normalizeUrl(raw: string): string {
  try {
    const u = new URL(raw);
    u.hash = '';
    if (u.pathname.length > 1 && u.pathname.endsWith('/')) {
      u.pathname = u.pathname.slice(0, -1);
    }
    return u.toString().toLowerCase();
  } catch {
    return raw.toLowerCase();
  }
}

function isValidHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value) return false;
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function normalizeResult(raw: SearXNGRawResult, defaultCategory: string): SearchResult | null {
  if (!raw.url || !raw.title) return null;

  const engine = raw.engine ?? raw.engines?.[0] ?? 'unknown';
  const category = raw.category ?? defaultCategory;

  // Image-specific fields (only map when it's an image result)
  const imgSrc = category === 'images' && isValidHttpUrl(raw.img_src) ? raw.img_src : null;
  const thumbnailSrc = category === 'images' && isValidHttpUrl(raw.thumbnail_src) ? raw.thumbnail_src : null;

  // Video-specific fields (only map when it's a video result)
  const thumbnail = category === 'videos' && isValidHttpUrl(raw.thumbnail) ? raw.thumbnail : null;
  const duration = category === 'videos' && typeof raw.length === 'string' && raw.length ? raw.length : null;

  return {
    title: String(raw.title).slice(0, 500),
    url: String(raw.url),
    content: raw.content ? String(raw.content).slice(0, 1000) : '',
    engine: String(engine),
    score: typeof raw.score === 'number' ? Math.round(raw.score * 1000) / 1000 : null,
    category,
    published_date: raw.publishedDate ?? null,
    img_src: imgSrc,
    thumbnail_src: thumbnailSrc,
    thumbnail,
    duration,
  };
}

function normalizeInfobox(raw: SearXNGRawInfobox): Infobox | null {
  if (!raw.infobox) return null;
  return {
    infobox: String(raw.infobox),
    content: typeof raw.content === 'string' ? raw.content.slice(0, 2000) : null,
    img_src: isValidHttpUrl(raw.img_src) ? raw.img_src : null,
    urls: (raw.urls ?? [])
      .filter((u) => u.title && u.url && isValidHttpUrl(u.url))
      .map((u) => ({ title: String(u.title), url: String(u.url) })),
    attributes: (raw.attributes ?? [])
      .filter((a) => a.label && a.value)
      .map((a) => ({ label: String(a.label), value: String(a.value) })),
  };
}

export class SearXNGAdapter implements SearchProvider {
  private readonly client: AxiosInstance;
  private readonly timeoutMs: number;

  constructor(
    baseUrl = config.searxngInternalUrl,
    timeoutMs = config.searxng.timeoutMs,
    apiKey = config.searxngApiKey,
  ) {
    this.timeoutMs = timeoutMs;
    this.client = axios.create({
      baseURL: baseUrl,
      timeout: timeoutMs,
      // Send Basic Auth on every request when an API key is configured.
      // The nginx gateway in production validates this against htpasswd (username: api).
      ...(apiKey ? { auth: { username: 'api', password: apiKey } } : {}),
    });
  }

  async search(params: SearchParams): Promise<SearchResponse> {
    const reqParams: Record<string, unknown> = {
      q: params.q,
      format: 'json',
      pageno: params.page,
      categories: params.category,
      safesearch: params.safe,
    };

    if (params.time_range) {
      reqParams['time_range'] = params.time_range;
    }

    const response = await this.client.get<SearXNGRawResponse>('/search', {
      params: reqParams,
    });

    const data = response.data;

    // Deduplicate by normalised URL
    const seen = new Set<string>();
    const results: SearchResult[] = [];

    for (const raw of data.results ?? []) {
      const result = normalizeResult(raw, params.category);
      if (!result) continue;
      const key = normalizeUrl(result.url);
      if (seen.has(key)) continue;
      seen.add(key);
      results.push(result);
    }

    const suggestions = (data.suggestions ?? [])
      .slice(0, config.searxng.maxSuggestions)
      .filter((s): s is string => typeof s === 'string');

    const answers = (data.answers ?? [])
      .filter((a): a is string => typeof a === 'string');

    const infoboxes = (data.infoboxes ?? [])
      .map(normalizeInfobox)
      .filter((b): b is Infobox => b !== null);

    return {
      query: params.q,
      page: params.page,
      category: params.category,
      results,
      suggestions,
      answers,
      infoboxes,
      source: 'searxng',
      cached: false,
    };
  }

  async suggestions(query: string): Promise<string[]> {
    const response = await this.client.get<unknown>('/autocompleter', {
      params: { q: query },
    });

    const data = response.data;

    if (!Array.isArray(data)) return [];

    // DuckDuckGo / OpenSearch format: ["query", ["suggestion1", "suggestion2", ...]]
    if (data.length >= 2 && Array.isArray(data[1])) {
      return (data[1] as unknown[])
        .slice(0, config.searxng.maxSuggestions)
        .filter((s): s is string => typeof s === 'string');
    }

    // Flat array format
    return data
      .slice(0, config.searxng.maxSuggestions)
      .filter((s): s is string => typeof s === 'string');
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const start = Date.now();
    try {
      await this.client.get('/', {
        timeout: this.timeoutMs,
        validateStatus: (status) => status < 500,
      });
      return { reachable: true, latency_ms: Date.now() - start };
    } catch {
      return { reachable: false, latency_ms: null };
    }
  }
}
