import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const CONTAINER_STATE_FILE = path.join(__dirname, '.container-state.json');

export default async () => {
  const container = await new PostgreSqlContainer('postgres:15-alpine').start();
  const connectionString = container.getConnectionUri();

  // Expose to tests
  process.env.TEST_DATABASE_URL = connectionString;

  // Run Prisma migrations
  execSync('npx prisma migrate deploy', {
    cwd: path.resolve(__dirname, '../../../../../packages/database'),
    env: { ...process.env, DATABASE_URL: connectionString },
    stdio: 'inherit',
  });

  // Save container info for teardown
  fs.writeFileSync(CONTAINER_STATE_FILE, JSON.stringify({ containerId: container.getId() }));

  // Store on global so tests can access
  (global as any).__TEST_CONTAINER__ = container;
};
