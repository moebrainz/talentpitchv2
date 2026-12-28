import {
  Body,
  Controller,
  Get,
  Header,
  Module,
  Param,
  ParseEnumPipe,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  adminAthleteQuery,
  adminAuditQuery,
  adminMediaQuery,
  adminOrganisationQuery,
  adminPermissionsSchema,
  adminReportQuery,
  adminUserQuery,
  adminVerificationQuery,
  athleteAdminSchema,
  correctBirthDateSchema,
  mediaModerationSchema,
  REFERENCE_KINDS,
  type ReferenceKind,
  reportUpdateSchema,
  reviewDecisionSchema,
  settingsSchema,
  userStatusSchema,
} from '@unboxtalent/shared';
import type { z } from 'zod';
import { AthletesModule } from '../athletes/athletes.module.js';
import { CurrentUser, Permissions } from '../auth/decorators.js';
import { ZBody, ZQuery } from '../common/zod.js';
import { MediaModule } from '../media/media.module.js';
import type { SessionUser } from '../platform/access.service.js';
import { EmailService } from '../platform/email.service.js';
import { SettingsService } from '../platform/settings.service.js';
import { ReportsModule } from '../reports/reports.module.js';
import { ReportsService } from '../reports/reports.service.js';
import { VerificationModule } from '../verification/verification.module.js';
import { VerificationService } from '../verification/verification.service.js';
import { AdminService } from './admin.service.js';
import { AnalyticsService } from './analytics.service.js';
import { ReferenceAdminService } from './reference-admin.service.js';

const OK = { ok: true } as const;
const Uuid = () => Param('id', ParseUUIDPipe);
const Kind = () =>
  Param('kind', new ParseEnumPipe(Object.fromEntries(REFERENCE_KINDS.map((kind) => [kind, kind]))));
const period = (days: string | undefined) => (days === '7' ? 7 : days === '90' ? 90 : 30);

/** The class-level rule covers anything an administrator of any kind may see. Each route narrows it. */
@ApiTags('Administration')
@Controller('admin')
@Permissions('SUPPORT', 'VERIFICATION', 'MODERATION')
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly analytics: AnalyticsService,
    private readonly reference: ReferenceAdminService,
    private readonly verification: VerificationService,
    private readonly reports: ReportsService,
    private readonly settings: SettingsService,
    private readonly email: EmailService,
  ) {}

  @Get('overview')
  overview() {
    return this.admin.overview();
  }

  @Get('users')
  @Permissions('SUPPORT', 'MODERATION')
  users(@ZQuery(adminUserQuery) query: z.infer<typeof adminUserQuery>) {
    return this.admin.users(query);
  }

  @Patch('users/:id/status')
  @Permissions('MODERATION')
  async userStatus(
    @CurrentUser() user: SessionUser,
    @Uuid() id: string,
    @ZBody(userStatusSchema) body: z.infer<typeof userStatusSchema>,
  ) {
    await this.admin.setUserStatus(user, id, body);
    return OK;
  }

  @Put('users/:id/permissions')
  @Permissions('SUPER')
  async userPermissions(
    @CurrentUser() user: SessionUser,
    @Uuid() id: string,
    @ZBody(adminPermissionsSchema) body: z.infer<typeof adminPermissionsSchema>,
  ) {
    await this.admin.setPermissions(user, id, body);
    return OK;
  }

  @Get('athletes')
  athletes(@ZQuery(adminAthleteQuery) query: z.infer<typeof adminAthleteQuery>) {
    return this.admin.athleteList(query);
  }

  @Get('athletes/:publicId')
  @Permissions('VERIFICATION', 'MODERATION')
  athlete(@CurrentUser() user: SessionUser, @Param('publicId') publicId: string) {
    return this.admin.athleteProfile(user, publicId);
  }

  @Post('athletes/:publicId/actions')
  @Permissions('MODERATION')
  async athleteAction(
    @CurrentUser() user: SessionUser,
    @Param('publicId') publicId: string,
    @ZBody(athleteAdminSchema) body: z.infer<typeof athleteAdminSchema>,
  ) {
    await this.admin.athleteAction(user, publicId, body);
    return OK;
  }

  @Put('athletes/:publicId/birth-date')
  @Permissions('VERIFICATION')
  async birthDate(
    @CurrentUser() user: SessionUser,
    @Param('publicId') publicId: string,
    @ZBody(correctBirthDateSchema) body: z.infer<typeof correctBirthDateSchema>,
  ) {
    await this.admin.correctBirthDate(user, publicId, body);
    return OK;
  }

  @Get('verifications')
  @Permissions('VERIFICATION')
  verifications(@ZQuery(adminVerificationQuery) query: z.infer<typeof adminVerificationQuery>) {
    return this.verification.list(query);
  }

  @Get('verifications/:id')
  @Permissions('VERIFICATION')
  verificationDetail(@CurrentUser() user: SessionUser, @Uuid() id: string) {
    return this.verification.detail(id, user);
  }

  @Patch('verifications/:id')
  @Permissions('VERIFICATION')
  async decide(
    @CurrentUser() user: SessionUser,
    @Uuid() id: string,
    @ZBody(reviewDecisionSchema) body: z.infer<typeof reviewDecisionSchema>,
  ) {
    await this.verification.decide(user, id, body);
    return OK;
  }

  @Get('media')
  @Permissions('MODERATION')
  media(@ZQuery(adminMediaQuery) query: z.infer<typeof adminMediaQuery>) {
    return this.admin.mediaQueue(query);
  }

  @Patch('media/:id')
  @Permissions('MODERATION')
  async moderate(
    @CurrentUser() user: SessionUser,
    @Uuid() id: string,
    @ZBody(mediaModerationSchema) body: z.infer<typeof mediaModerationSchema>,
  ) {
    await this.admin.moderate(user, id, body);
    return OK;
  }

  @Get('reports')
  @Permissions('MODERATION')
  reportList(@ZQuery(adminReportQuery) query: z.infer<typeof adminReportQuery>) {
    return this.reports.list(query);
  }

  @Patch('reports/:id')
  @Permissions('MODERATION')
  async report(
    @CurrentUser() user: SessionUser,
    @Uuid() id: string,
    @ZBody(reportUpdateSchema) body: z.infer<typeof reportUpdateSchema>,
  ) {
    await this.reports.update(user, id, body);
    return OK;
  }

  @Get('organisations')
  @Permissions('VERIFICATION', 'SUPPORT')
  organisations(@ZQuery(adminOrganisationQuery) query: z.infer<typeof adminOrganisationQuery>) {
    return this.admin.organisations(query);
  }

  @Get('reference/:kind')
  @Permissions('SUPPORT')
  referenceList(@Kind() kind: ReferenceKind) {
    return this.reference.list(kind);
  }

  @Post('reference/:kind')
  @Permissions('SUPPORT')
  async referenceCreate(
    @CurrentUser() user: SessionUser,
    @Kind() kind: ReferenceKind,
    @Body() body: unknown,
  ) {
    await this.reference.save(user, kind, null, body);
    return OK;
  }

  @Put('reference/:kind/:id')
  @Permissions('SUPPORT')
  async referenceUpdate(
    @CurrentUser() user: SessionUser,
    @Kind() kind: ReferenceKind,
    @Uuid() id: string,
    @Body() body: unknown,
  ) {
    await this.reference.save(user, kind, id, body);
    return OK;
  }

  @Get('audit-logs')
  @Permissions('SUPER')
  audit(@ZQuery(adminAuditQuery) query: z.infer<typeof adminAuditQuery>) {
    return this.admin.auditLog(query);
  }

  @Get('test-mailbox')
  @Permissions('SUPER')
  testMailbox() {
    return this.email.testMailbox();
  }

  @Get('analytics')
  analyticsSummary(@Query('days') days?: string) {
    return this.analytics.summary(period(days));
  }

  @Get('analytics.csv')
  @Permissions('SUPPORT')
  @Header('content-type', 'text/csv; charset=utf-8')
  @Header('content-disposition', 'attachment; filename="unboxtalent-analytics.csv"')
  analyticsCsv(@CurrentUser() user: SessionUser, @Query('days') days?: string) {
    return this.analytics.csv(user, period(days));
  }

  @Get('settings')
  @Permissions('SUPER')
  getSettings() {
    return this.settings.get();
  }

  @Put('settings')
  @Permissions('SUPER')
  async saveSettings(
    @CurrentUser() user: SessionUser,
    @ZBody(settingsSchema) body: z.infer<typeof settingsSchema>,
  ) {
    await this.admin.saveSettings(user, body);
    return OK;
  }
}

@Module({
  imports: [AthletesModule, MediaModule, VerificationModule, ReportsModule],
  controllers: [AdminController],
  providers: [AdminService, AnalyticsService, ReferenceAdminService],
})
export class AdminModule {}
