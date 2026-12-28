import { Controller, Get, Headers, Inject } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { Public } from '../auth/decorators.js';
import { notFound } from '../common/errors.js';
import { sameText } from '../common/util.js';
import { CONFIG, type Config } from '../config.js';
import { JobsService } from './jobs.service.js';

/** For hosts without timers. Vercel calls this on the schedule in vercel.json and sends CRON_SECRET with it. */
@ApiExcludeController()
@Controller('jobs')
@Public()
export class JobsController {
  constructor(
    private readonly jobs: JobsService,
    @Inject(CONFIG) private readonly config: Config,
  ) {}

  @Get('run')
  async run(@Headers('authorization') authorization = ''): Promise<{ ok: true }> {
    const secret = this.config.CRON_SECRET;
    if (!secret || !sameText(authorization, `Bearer ${secret}`)) throw notFound('That page');
    await this.jobs.sendEmail();
    await this.jobs.hourly();
    return { ok: true };
  }
}
