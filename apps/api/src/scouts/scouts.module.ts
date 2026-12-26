import {
  Controller,
  Delete,
  Get,
  HttpCode,
  Module,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  comparisonSchema,
  discoverSchema,
  evaluationNoteSchema,
  MAX_COMPARE,
  pageSchema,
  scoutProfileSchema,
  scoutVerificationSchema,
  shortlistAthleteSchema,
  shortlistSchema,
} from '@unboxtalent/shared';
import type { z } from 'zod';
import { AthletesModule } from '../athletes/athletes.module.js';
import { AthletesService } from '../athletes/athletes.service.js';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { Limit } from '../common/limits.js';
import { ZBody, ZQuery } from '../common/zod.js';
import { AccessService, type SessionUser } from '../platform/access.service.js';
import { VerificationModule } from '../verification/verification.module.js';
import { VerificationService } from '../verification/verification.service.js';
import { ScoutsService } from './scouts.service.js';

const OK = { ok: true } as const;
const Uuid = () => Param('id', ParseUUIDPipe);

/** Everything except the profile and verification routes needs a verified scout; the service checks each time. */
@ApiTags('Scouts')
@Controller()
@Roles('SCOUT')
export class ScoutsController {
  constructor(
    private readonly scouts: ScoutsService,
    private readonly verification: VerificationService,
    private readonly athletes: AthletesService,
    private readonly access: AccessService,
  ) {}

  @Get('scouts/profile')
  profile(@CurrentUser() user: SessionUser) {
    return this.scouts.profile(user);
  }

  @Post('scouts/profile')
  async createProfile(
    @CurrentUser() user: SessionUser,
    @ZBody(scoutProfileSchema) body: z.infer<typeof scoutProfileSchema>,
  ) {
    await this.scouts.saveProfile(user, body);
    return OK;
  }

  @Put('scouts/profile')
  async updateProfile(
    @CurrentUser() user: SessionUser,
    @ZBody(scoutProfileSchema) body: z.infer<typeof scoutProfileSchema>,
  ) {
    await this.scouts.saveProfile(user, body);
    return OK;
  }

  @Post('scouts/verification')
  @Limit(10, 60)
  async submit(
    @CurrentUser() user: SessionUser,
    @ZBody(scoutVerificationSchema) body: z.infer<typeof scoutVerificationSchema>,
  ) {
    await this.verification.submitForScout(user, body);
    return OK;
  }

  @Get('scouts/overview')
  overview(@CurrentUser() user: SessionUser) {
    return this.scouts.overview(user);
  }

  @Get('scouts/discover')
  @Limit(120, 1)
  async discover(
    @CurrentUser() user: SessionUser,
    @ZQuery(discoverSchema) query: z.infer<typeof discoverSchema>,
  ) {
    return this.athletes.search({ user, scout: await this.access.requireScout(user) }, query);
  }

  @Get('shortlists')
  shortlists(@CurrentUser() user: SessionUser) {
    return this.scouts.shortlists(user);
  }

  @Post('shortlists')
  createShortlist(
    @CurrentUser() user: SessionUser,
    @ZBody(shortlistSchema) body: z.infer<typeof shortlistSchema>,
  ) {
    return this.scouts.createShortlist(user, body.name);
  }

  @Get('shortlists/:id')
  shortlist(@CurrentUser() user: SessionUser, @Uuid() id: string) {
    return this.scouts.shortlist(user, id);
  }

  @Delete('shortlists/:id')
  async deleteShortlist(@CurrentUser() user: SessionUser, @Uuid() id: string) {
    await this.scouts.deleteShortlist(user, id);
    return OK;
  }

  @Post('shortlists/:id/athletes')
  @HttpCode(200)
  async add(
    @CurrentUser() user: SessionUser,
    @Uuid() id: string,
    @ZBody(shortlistAthleteSchema) body: z.infer<typeof shortlistAthleteSchema>,
  ) {
    await this.scouts.addToShortlist(user, id, body);
    return OK;
  }

  @Delete('shortlists/:id/athletes/:publicId')
  async removeAthlete(
    @CurrentUser() user: SessionUser,
    @Uuid() id: string,
    @Param('publicId') publicId: string,
  ) {
    await this.scouts.removeFromShortlist(user, id, publicId);
    return OK;
  }

  @Get('scouts/compare')
  compare(@CurrentUser() user: SessionUser, @Query('sport') sport: string, @Query('ids') ids: string) {
    const list = [
      ...new Set(
        String(ids ?? '')
          .split(',')
          .filter(Boolean),
      ),
    ].slice(0, MAX_COMPARE);
    return this.scouts.compare(user, sport === 'basketball' ? 'basketball' : 'football', list);
  }

  @Get('comparisons')
  comparisons(@CurrentUser() user: SessionUser) {
    return this.scouts.comparisons(user);
  }

  @Post('comparisons')
  async saveComparison(
    @CurrentUser() user: SessionUser,
    @ZBody(comparisonSchema) body: z.infer<typeof comparisonSchema>,
  ) {
    await this.scouts.saveComparison(user, body);
    return OK;
  }

  @Delete('comparisons/:id')
  async deleteComparison(@CurrentUser() user: SessionUser, @Uuid() id: string) {
    await this.scouts.deleteComparison(user, id);
    return OK;
  }

  @Get('evaluation-notes')
  notes(
    @CurrentUser() user: SessionUser,
    @ZQuery(pageSchema) { page }: z.infer<typeof pageSchema>,
    @Query('athlete') athlete?: string,
  ) {
    return this.scouts.notes(user, page, athlete);
  }

  @Post('athletes/:publicId/evaluation-notes')
  async addNote(
    @CurrentUser() user: SessionUser,
    @Param('publicId') publicId: string,
    @ZBody(evaluationNoteSchema) body: z.infer<typeof evaluationNoteSchema>,
  ) {
    await this.scouts.addNote(user, publicId, body);
    return OK;
  }

  @Patch('evaluation-notes/:id')
  async editNote(
    @CurrentUser() user: SessionUser,
    @Uuid() id: string,
    @ZBody(evaluationNoteSchema) body: z.infer<typeof evaluationNoteSchema>,
  ) {
    await this.scouts.editNote(user, id, body);
    return OK;
  }

  @Delete('evaluation-notes/:id')
  async deleteNote(@CurrentUser() user: SessionUser, @Uuid() id: string) {
    await this.scouts.deleteNote(user, id);
    return OK;
  }
}

@Module({
  imports: [AthletesModule, VerificationModule],
  controllers: [ScoutsController],
  providers: [ScoutsService],
})
export class ScoutsModule {}
