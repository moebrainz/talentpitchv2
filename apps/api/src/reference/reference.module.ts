import { Controller, Get, Injectable, Module, NotFoundException, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { PositionDto, ReferenceDto, SportId } from '@unboxtalent/shared';
import { toPosition } from '../athletes/athlete.mapper.js';
import { Public } from '../auth/decorators.js';
import { SettingsService } from '../platform/settings.service.js';
import { PrismaService } from '../prisma.js';

const byName = { orderBy: { name: 'asc' }, where: { active: true } } as const;

@Injectable()
export class ReferenceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
  ) {}

  async all(): Promise<ReferenceDto> {
    const [countries, sports, seasons, policy] = await Promise.all([
      this.prisma.country.findMany({ ...byName, include: { regions: byName } }),
      this.prisma.sport.findMany({
        orderBy: { sortOrder: 'asc' },
        include: {
          positions: { where: { active: true }, orderBy: { sortOrder: 'asc' } },
          metrics: { where: { active: true }, orderBy: { sortOrder: 'asc' } },
          competitions: byName,
        },
      }),
      this.prisma.season.findMany({ where: { active: true }, orderBy: { startDate: 'desc' } }),
      this.settings.get(),
    ]);
    return {
      // Nigeria comes first because it is the launch market.
      countries: countries
        .map(({ id, name, code, regions }) => ({
          id,
          name,
          code,
          regions: regions.map((region) => ({ id: region.id, name: region.name })),
        }))
        .sort((a, b) => Number(b.code === 'NG') - Number(a.code === 'NG')),
      sports: sports.map((sport) => ({
        id: sport.id as SportId,
        name: sport.name,
        positions: sport.positions.map(toPosition),
        metrics: sport.metrics.map(({ id, key, name, shortLabel, valueType, maxValue }) => ({
          id,
          key,
          name,
          shortLabel,
          valueType,
          maxValue,
        })),
        competitions: sport.competitions.map(({ id, name, level }) => ({ id, name, level })),
      })),
      seasons: seasons.map(({ id, name }) => ({ id, name })),
      policy: {
        minimumAge: policy.minimumAge,
        adultAge: policy.adultAge,
        allowMultipleSports: policy.allowMultipleSports,
      },
      announcement: policy.announcement,
    };
  }
}

@ApiTags('Reference data')
@Controller()
@Public()
export class ReferenceController {
  constructor(private readonly reference: ReferenceService) {}

  @Get('reference')
  all(): Promise<ReferenceDto> {
    return this.reference.all();
  }

  @Get('sports')
  async sports() {
    return (await this.reference.all()).sports.map(({ id, name }) => ({ id, name }));
  }

  @Get('sports/:sport/positions')
  async positions(@Param('sport') sport: string): Promise<PositionDto[]> {
    const found = (await this.reference.all()).sports.find((entry) => entry.id === sport);
    if (!found) throw new NotFoundException();
    return found.positions;
  }
}

@Module({ controllers: [ReferenceController], providers: [ReferenceService] })
export class ReferenceModule {}
