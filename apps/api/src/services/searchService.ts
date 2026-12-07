import type { SearchProvider } from '../providers/SearchProvider';
import { SearXNGAdapter } from '../providers/SearXNGAdapter';
import type { SearchParams, SearchResponse } from '../types/search';

let provider: SearchProvider = new SearXNGAdapter();

/** Replace the active provider — used in tests to inject a mock. */
export function setProvider(p: SearchProvider): void {
  provider = p;
}

export function getProvider(): SearchProvider {
  return provider;
}

export async function executeSearch(params: SearchParams): Promise<SearchResponse> {
  return provider.search(params);
}

/** Wraps suggestions so a provider failure degrades to an empty array. */
export async function fetchSuggestions(query: string): Promise<string[]> {
  try {
    return await provider.suggestions(query);
  } catch {
    return [];
  }
}
