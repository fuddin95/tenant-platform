import { createApp } from './server';
import { env } from './utils/env';
import { db } from './db/client';
import { makeContainer } from './container';

const container = makeContainer(db, env);
const app = createApp(container.routers);

app.listen(env.PORT, () => {
  console.warn(`Backend listening on port ${env.PORT}`);
});
