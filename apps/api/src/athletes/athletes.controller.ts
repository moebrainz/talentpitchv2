import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  achievementSchema,
  basketballProfileSchema,
  createAthleteSchema,
  discoverSchema,
  footballProfileSchema,
  privacySchema,
  publicSearchSchema,
  statisticsSchema,
  teamHistorySchema,
  updateAthleteSchema,
} from '@unboxtalent/shared';
import type { Request } from 'express';
import type { z } from 'zod';
import { CurrentUser, OptionalUser, Public, Roles } from '../auth/decorators.js';
import { Limit } from '../common/limits.js';
import { hmac, isoDay } from '../common/util.js';
import { ZBody, ZQuery } from '../common/zod.js';
import { CONFIG, type Config } from '../config.js';
import { AccessService, type SessionUser } from '../platform/access.service.js';
import { AthletesService } from './athletes.service.js';
import { RecordsService } from './records.service.js';

const OK = { ok: true } as const;
const Uuid = () => Param('id', ParseUUIDPipe);

/**
 * In managed routes `:ref` is "me" for the signed-in athlete, or an athlete's public id when a guardian who
 * holds consent manages a minor's profile.
 */
@ApiTags('Athletes')
@Controller('athletes')
export class AthletesController {
  constructor(
    private readonly athletes: AthletesService,
    private readonly records: RecordsService,
    private readonly access: AccessService,
    @Inject(CONFIG) private readonly config: Config,
  ) {}

  /** Public-safe search. Verified scouts get more filters from /scouts/discover. */
  @Get()
  @Public()
  @Limit(120, 1)
  search(@ZQuery(publicSearchSchema) query: z.infer<typeof publicSearchSchema>) {
    return this.athletes.search({}, discoverSchema.parse(query));
  }

  @Get('featured')
  @Public()
  featured(@Query('sport') sport?: string) {
    return this.athletes.featured(sport === 'basketball' ? 'basketball' : 'football');
  }

  @Post()
  @Roles('ATHLETE')
  create(
    @CurrentUser() user: SessionUser,
    @ZBody(createAthleteSchema) body: z.infer<typeof createAthleteSchema>,
  ) {
    return this.athletes.create(user, body);
  }

  @Get(':publicId')
  @Public()
  @Limit(240, 1)
  async profile(@Param('publicId') publicId: string, @OptionalUser() user?: SessionUser) {
    return this.athletes.profile(await this.access.viewer(user), publicId);
  }

  @Post(':publicId/views')
  @Public()
  @HttpCode(202)
  @Limit(60, 1)
  async view(
    @Param('publicId') publicId: string,
    @Query('from') from: string,
    @Req() request: Request,
    @OptionalUser() user?: SessionUser,
  ) {
    const who = user?.id ?? `${request.ip}|${request.headers['user-agent'] ?? ''}`;
    const key = hmac(this.config.SIGNING_SECRET, `view:${isoDay(new Date())}:${who}`);
    await this.athletes.recordView(await this.access.viewer(user), publicId, key, from === 'search');
    return OK;
  }

  @Get(':ref/manage')
  managed(@CurrentUser() user: SessionUser, @Param('ref') ref: string) {
    return this.athletes.managedDto(user, ref);
  }

  @Get(':ref/preview')
  preview(@CurrentUser() user: SessionUser, @Param('ref') ref: string) {
    return this.athletes.preview(user, ref);
  }

  @Get(':ref/activity')
  activity(@CurrentUser() user: SessionUser, @Param('ref') ref: string, @Query('days') days?: string) {
    return this.athletes.activity(user, ref, days === '7' ? 7 : days === '90' ? 90 : 30);
  }

  @Patch(':ref')
  async update(
    @CurrentUser() user: SessionUser,
    @Param('ref') ref: string,
    @ZBody(updateAthleteSchema) body: z.infer<typeof updateAthleteSchema>,
  ) {
    await this.athletes.update(user, ref, body);
    return OK;
  }

  @Put(':ref/privacy')
  async privacy(
    @CurrentUser() user: SessionUser,
    @Param('ref') ref: string,
    @ZBody(privacySchema) body: z.infer<typeof privacySchema>,
  ) {
    await this.athletes.setPrivacy(user, ref, body);
    return OK;
  }

  @Put(':ref/football-profile')
  async football(
    @CurrentUser() user: SessionUser,
    @Param('ref') ref: string,
    @ZBody(footballProfileSchema) body: z.infer<typeof footballProfileSchema>,
  ) {
    await this.athletes.setFootball(user, ref, body);
    return OK;
  }

  @Put(':ref/basketball-profile')
  async basketball(
    @CurrentUser() user: SessionUser,
    @Param('ref') ref: string,
    @ZBody(basketballProfileSchema) body: z.infer<typeof basketballProfileSchema>,
  ) {
    await this.athletes.setBasketball(user, ref, body);
    return OK;
  }

  @Post(':ref/publish')
  @HttpCode(200)
  async publish(@CurrentUser() user: SessionUser, @Param('ref') ref: string) {
    await this.athletes.publish(user, ref);
    return OK;
  }

  @Post(':ref/deactivate')
  @HttpCode(200)
  async deactivate(@CurrentUser() user: SessionUser, @Param('ref') ref: string) {
    await this.athletes.deactivate(user, ref);
    return OK;
  }

  @Post(':ref/team-history')
  async addCareer(
    @CurrentUser() user: SessionUser,
    @Param('ref') ref: string,
    @ZBody(teamHistorySchema) body: z.infer<typeof teamHistorySchema>,
  ) {
    await this.records.saveCareer(user, ref, null, body);
    return OK;
  }

  @Patch(':ref/team-history/:id')
  async editCareer(
    @CurrentUser() user: SessionUser,
    @Param('ref') ref: string,
    @Uuid() id: string,
    @ZBody(teamHistorySchema) body: z.infer<typeof teamHistorySchema>,
  ) {
    await this.records.saveCareer(user, ref, id, body);
    return OK;
  }

  @Delete(':ref/team-history/:id')
  async deleteCareer(@CurrentUser() user: SessionUser, @Param('ref') ref: string, @Uuid() id: string) {
    await this.records.remove(user, ref, 'career', id);
    return OK;
  }

  @Post(':ref/statistics')
  async addStatistics(
    @CurrentUser() user: SessionUser,
    @Param('ref') ref: string,
    @ZBody(statisticsSchema) body: z.infer<typeof statisticsSchema>,
  ) {
    await this.records.saveStatistics(user, ref, null, body);
    return OK;
  }

  @Patch(':ref/statistics/:id')
  async editStatistics(
    @CurrentUser() user: SessionUser,
    @Param('ref') ref: string,
    @Uuid() id: string,
    @ZBody(statisticsSchema) body: z.infer<typeof statisticsSchema>,
  ) {
    await this.records.saveStatistics(user, ref, id, body);
    return OK;
  }

  @Delete(':ref/statistics/:id')
  async deleteStatistics(@CurrentUser() user: SessionUser, @Param('ref') ref: string, @Uuid() id: string) {
    await this.records.remove(user, ref, 'statistics', id);
    return OK;
  }

  @Post(':ref/achievements')
  async addAchievement(
    @CurrentUser() user: SessionUser,
    @Param('ref') ref: string,
    @ZBody(achievementSchema) body: z.infer<typeof achievementSchema>,
  ) {
    await this.records.saveAchievement(user, ref, null, body);
    return OK;
  }

  @Patch(':ref/achievements/:id')
  async editAchievement(
    @CurrentUser() user: SessionUser,
    @Param('ref') ref: string,
    @Uuid() id: string,
    @ZBody(achievementSchema) body: z.infer<typeof achievementSchema>,
  ) {
    await this.records.saveAchievement(user, ref, id, body);
    return OK;
  }

  @Delete(':ref/achievements/:id')
  async deleteAchievement(@CurrentUser() user: SessionUser, @Param('ref') ref: string, @Uuid() id: string) {
    await this.records.remove(user, ref, 'achievement', id);
    return OK;
  }

  @Get(':publicId/statistics')
  @Public()
  async statistics(@Param('publicId') publicId: string, @OptionalUser() user?: SessionUser) {
    return (await this.athletes.profile(await this.access.viewer(user), publicId)).statistics;
  }

  @Get(':publicId/media')
  @Public()
  async media(@Param('publicId') publicId: string, @OptionalUser() user?: SessionUser) {
    const { videos, photos } = await this.athletes.profile(await this.access.viewer(user), publicId);
    return { videos, photos };
  }
}
