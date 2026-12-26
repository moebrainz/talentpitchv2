import { Controller, HttpCode, Module, Param, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { submitVerificationSchema } from '@unboxtalent/shared';
import type { z } from 'zod';
import { CurrentUser } from '../auth/decorators.js';
import { Limit } from '../common/limits.js';
import { ZBody } from '../common/zod.js';
import type { SessionUser } from '../platform/access.service.js';
import { VerificationService } from './verification.service.js';

@ApiTags('Verification')
@Controller('athletes/:ref/verifications')
export class VerificationController {
  constructor(private readonly verification: VerificationService) {}

  @Post()
  @HttpCode(201)
  @Limit(30, 60)
  async submit(
    @CurrentUser() user: SessionUser,
    @Param('ref') ref: string,
    @ZBody(submitVerificationSchema) body: z.infer<typeof submitVerificationSchema>,
  ) {
    await this.verification.submitForAthlete(user, ref, body);
    return { ok: true };
  }
}

@Module({
  controllers: [VerificationController],
  providers: [VerificationService],
  exports: [VerificationService],
})
export class VerificationModule {}
