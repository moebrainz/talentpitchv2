import { NestFactory } from '@nestjs/core';
import { ExpressAdapter, type NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module.js';
import type { Config } from './config.js';

export async function createApp(config: Config): Promise<NestExpressApplication> {
  // Named here because Nest would otherwise look it up by name at run time, which a bundle cannot follow.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, new ExpressAdapter(), {
    bufferLogs: true,
  });
  app.useLogger(app.get(Logger));
  app.set('trust proxy', config.TRUST_PROXY_HOPS);
  app.disable('x-powered-by');
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));
  app.useBodyParser('json', { limit: '100kb' });
  app.enableCors({ origin: config.WEB_URL, credentials: true });
  app.setGlobalPrefix('api/v1');
  app.enableShutdownHooks();
  if (config.NODE_ENV !== 'production') {
    const document = new DocumentBuilder()
      .setTitle('unboxtalent API')
      .setDescription(
        'Sessions use an HTTP-only cookie set by POST /api/v1/auth/login. Routes need a session unless they say otherwise.',
      )
      .setVersion('1')
      .addCookieAuth('unboxtalent.session_token')
      .build();
    SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, document));
  }
  return app;
}
