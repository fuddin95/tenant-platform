import { makeContainer } from '../container';
import type { Env } from '../utils/env';

// Minimal env that satisfies the Env shape used by makeContainer.
// JWT_SECRET must be >=32 chars; S3 values just need to be non-empty strings.
const mockEnv: Env = {
  PORT: '3001',
  DATABASE_URL: 'postgresql://test:test@localhost:5432/test',
  JWT_SECRET: 'test-secret-that-is-at-least-32-characters-long',
  AWS_REGION: 'ca-central-1',
  AWS_S3_BUCKET: 'test-bucket',
  AWS_KMS_KEY_ID: 'test-kms-key',
  AWS_ACCESS_KEY_ID: 'test-access-key',
  AWS_SECRET_ACCESS_KEY: 'test-secret-key',
  FRONTEND_URL: 'http://localhost:3000',
  OAUTH_ENABLED: true,
  GOOGLE_CLIENT_ID: 'test-google-client-id',
  GOOGLE_CLIENT_SECRET: 'test-google-client-secret',
  GOOGLE_REDIRECT_URI: 'http://localhost:3001/api/v1/auth/google/callback',
};

// Repos receive db as a plain parameter — an empty object is sufficient
// because no repo calls are made during construction.
const mockDb = {} as Parameters<typeof makeContainer>[0];

describe('makeContainer', () => {
  it('returns a container with 8 routers without throwing', () => {
    const container = makeContainer(mockDb, mockEnv);
    expect(Array.isArray(container.routers)).toBe(true);
    expect(container.routers).toHaveLength(8);
  });

  it('each router entry has a path and a router object', () => {
    const container = makeContainer(mockDb, mockEnv);
    for (const entry of container.routers) {
      expect(typeof entry.path).toBe('string');
      expect(entry.path.startsWith('/')).toBe(true);
      expect(typeof entry.router).toBe('function');
    }
  });

  // OAUTH_ENABLED=false is the whole point of the flag: the app must still
  // wire up completely with no Google credentials present at all.
  it('builds every router with OAuth disabled and no Google credentials', () => {
    const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI, ...rest } = mockEnv;
    const container = makeContainer(mockDb, { ...rest, OAUTH_ENABLED: false });
    expect(container.routers).toHaveLength(8);
  });
});
