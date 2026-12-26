import { Controller, Delete, Get, HttpCode, Module, Param, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { guardianDecisionSchema, guardianPermissionsSchema, inviteGuardianSchema } from '@unboxtalent/shared';
import type { z } from 'zod';
import { AthletesModule } from '../athletes/athletes.module.js';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { Limit } from '../common/limits.js';
import { ZBody } from '../common/zod.js';
import type { SessionUser } from '../platform/access.service.js';
import { GuardiansService } from './guardians.service.js';

const OK = { ok: true } as const;

@ApiTags('Guardians')
@Controller('guardians')
export class GuardiansController {
  constructor(private readonly guardians: GuardiansService) {}

  @Post('invitations')
  @Roles('ATHLETE')
  @Limit(5, 60)
  async invite(
    @CurrentUser() user: SessionUser,
    @ZBody(inviteGuardianSchema) body: z.infer<typeof inviteGuardianSchema>,
  ) {
    await this.guardians.invite(user, body);
    return OK;
  }

  @Get('invitations')
  @Limit(30, 15)
  invitation(@CurrentUser() user: SessionUser, @Query('token') token: string) {
    return this.guardians.invitation(user, String(token ?? ''));
  }

  @Post('invitations/decision')
  @HttpCode(200)
  @Limit(30, 15)
  async decide(
    @CurrentUser() user: SessionUser,
    @Query('token') token: string,
    @ZBody(guardianDecisionSchema) body: z.infer<typeof guardianDecisionSchema>,
  ) {
    await this.guardians.decide(user, String(token ?? ''), body);
    return OK;
  }

  @Get('athletes')
  @Roles('GUARDIAN')
  athletes(@CurrentUser() user: SessionUser) {
    return this.guardians.list(user);
  }

  @Put('athletes/:publicId/permissions')
  @Roles('GUARDIAN')
  async permissions(
    @CurrentUser() user: SessionUser,
    @Param('publicId') ref: string,
    @ZBody(guardianPermissionsSchema) body: z.infer<typeof guardianPermissionsSchema>,
  ) {
    await this.guardians.setPermissions(user, ref, body);
    return OK;
  }

  @Delete('athletes/:publicId/consent')
  @Roles('GUARDIAN')
  async withdraw(@CurrentUser() user: SessionUser, @Param('publicId') ref: string) {
    await this.guardians.withdraw(user, ref);
    return OK;
  }
}

@Module({ imports: [AthletesModule], controllers: [GuardiansController], providers: [GuardiansService] })
export class GuardiansModule {}
