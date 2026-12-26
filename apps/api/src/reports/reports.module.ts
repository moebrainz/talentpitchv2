import { Controller, HttpCode, Module, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { reportSchema } from '@unboxtalent/shared';
import type { z } from 'zod';
import { AnyStatus, OptionalUser, Public } from '../auth/decorators.js';
import { Limit } from '../common/limits.js';
import { ZBody } from '../common/zod.js';
import type { SessionUser } from '../platform/access.service.js';
import { ReportsService } from './reports.service.js';

@ApiTags('Reports')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Post()
  @Public()
  @AnyStatus()
  @HttpCode(201)
  @Limit(10, 60)
  async create(@ZBody(reportSchema) body: z.infer<typeof reportSchema>, @OptionalUser() user?: SessionUser) {
    await this.reports.create(user, body);
    return { ok: true };
  }
}

@Module({ controllers: [ReportsController], providers: [ReportsService], exports: [ReportsService] })
export class ReportsModule {}
