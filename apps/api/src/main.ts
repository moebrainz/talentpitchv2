import 'reflect-metadata';
import * as Sentry from '@sentry/node';
import { createApp } from './create-app.js';
import { loadConfig } from './config.js';

const config = loadConfig();
if (config.SENTRY_DSN) {
  Sentry.init({
    dsn: config.SENTRY_DSN,
    environment: config.NODE_ENV,
    tracesSampleRate: 0,
    // Errors only. Nothing about the person who made the request leaves the platform.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      databaseQueryData: false,
      stackFrameVariables: false,
    },
  });
}
const app = await createApp(config);
await app.listen(config.PORT);
