import { createApp } from './server';
import { env } from './utils/env';
import { db } from './db/client';
import { makeContainer } from './container';
import { logger } from './utils/logger';

const container = makeContainer(db, env);
const app = createApp(container.routers);

app.listen(env.PORT, () => {
  logger.info('backend.start', { port: env.PORT });
});
