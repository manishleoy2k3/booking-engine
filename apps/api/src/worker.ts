import { createDb } from '@booking/db';
import { createApp, type AppEnv } from './app.js';
import { processDueJobs } from './routes/jobs.js';

export default {
  async fetch(request: Request, env: AppEnv): Promise<Response> {
    const db = createDb(env.DATABASE_URL);
    const app = createApp(
      () => db,
      () => env
    );
    return app.fetch(request, env);
  },

  async scheduled(_event: ScheduledEvent, env: AppEnv): Promise<void> {
    const db = createDb(env.DATABASE_URL);
    await processDueJobs(db, env);
  },
};
