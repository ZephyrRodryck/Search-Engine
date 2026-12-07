import nock from 'nock';
import { beforeAll, afterAll, afterEach } from 'vitest';
import { setProvider } from '../src/services/searchService';
import { SearXNGAdapter } from '../src/providers/SearXNGAdapter';

beforeAll(() => {
  // Block all real network calls — tests must use nock interceptors or mocks
  nock.disableNetConnect();
  // Allow supertest's loopback connections
  nock.enableNetConnect('127.0.0.1');
});

afterEach(() => {
  nock.cleanAll();
  // Reset to real adapter between tests (individual tests swap it if needed)
  setProvider(new SearXNGAdapter());
});

afterAll(() => {
  nock.enableNetConnect();
  nock.restore();
});
