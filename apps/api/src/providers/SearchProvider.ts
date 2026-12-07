import type { SearchParams, SearchResponse, HealthCheckResult } from '../types/search';

export interface SearchProvider {
  search(params: SearchParams): Promise<SearchResponse>;
  suggestions(query: string): Promise<string[]>;
  healthCheck(): Promise<HealthCheckResult>;
}
