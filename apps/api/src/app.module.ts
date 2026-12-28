import { Controller, Get, Module, ServiceUnavailableException } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ApiTags } from '@nestjs/swagger';
import { ThrottlerModule } from '@nestjs/throttler';
import { randomUUID } from 'node:crypto';
import { LoggerModule } from 'nestjs-pino';
import { AdminModule } from './admin/admin.module.js';
import { AthletesModule } from './athletes/athletes.module.js';
import { AuthGuard } from './auth/auth.guard.js';
import { AuthModule } from './auth/auth.module.js';
import { Public } from './auth/decorators.js';
import { ErrorFilter } from './common/errors.js';
import { LimitGuard, throttlerOptions } from './common/limits.js';
import { loadConfig } from './config.js';
import { ConnectionsModule } from './connections/connections.module.js';
import { GuardiansModule } from './guardians/guardians.module.js';
import { JobsController } from './jobs/jobs.controller.js';
import { JobsService } from './jobs/jobs.service.js';
import { MediaModule } from './media/media.module.js';
import { PlatformModule } from './platform/platform.module.js';
import { PrismaService } from './prisma.js';
import { ReferenceModule } from './reference/reference.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { ScoutsModule } from './scouts/scouts.module.js';
import { VerificationModule } from './verification/verification.module.js';

@ApiTags('Health')
@Controller('health')
@Public()
class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('live')
  live() {
    return { status: 'ok' };
  }

  @Get('ready')
  async ready() {
    await this.prisma.$queryRaw`SELECT 1`.catch(() => {
      throw new ServiceUnavailableException('Database is not reachable');
    });
    return { status: 'ok' };
  }
}

@Module({
  imports: [
    LoggerModule.forRootAsync({
      useFactory: () => ({
        pinoHttp: {
          level: loadConfig().LOG_LEVEL,
          genReqId: () => randomUUID(),
          autoLogging: { ignore: (request) => request.url?.includes('/health/') ?? false },
          // Request lines leave out headers, bodies and query strings, which can hold tokens and personal data.
          serializers: {
            req: (request: { id: string; method: string; url: string }) => ({
              id: request.id,
              method: request.method,
              path: request.url.split('?')[0],
            }),
            res: (response: { statusCode: number }) => ({ status: response.statusCode }),
          },
        },
      }),
    }),
    ThrottlerModule.forRoot(throttlerOptions),
    // Vercel only runs code while it answers a request, so timers are left out there. See JobsController.
    ScheduleModule.forRoot({ cronJobs: !process.env.VERCEL, intervals: !process.env.VERCEL }),
    PlatformModule,
    AuthModule,
    ReferenceModule,
    MediaModule,
    AthletesModule,
    VerificationModule,
    GuardiansModule,
    ScoutsModule,
    ConnectionsModule,
    ReportsModule,
    AdminModule,
  ],
  controllers: [HealthController, JobsController],
  providers: [
    JobsService,
    { provide: APP_FILTER, useClass: ErrorFilter },
    // Order matters: limits are counted per user, so the user has to be known first.
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: LimitGuard },
  ],
})
export class AppModule {}
