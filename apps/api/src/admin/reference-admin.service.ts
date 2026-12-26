import { Injectable } from '@nestjs/common';
import { type ReferenceKind, referenceSchemas } from '@unboxtalent/shared';
import type { z } from 'zod';
import { normalizeName, parseDay } from '../common/util.js';
import { parse } from '../common/zod.js';
import type { SessionUser } from '../platform/access.service.js';
import { AuditService } from '../platform/audit.service.js';
import { PrismaService } from '../prisma.js';

type Input<K extends ReferenceKind> = z.output<(typeof referenceSchemas)[K]>;
const TAKE = 500;

/** Reference rows are switched off rather than deleted, because athletes' records point at them. */
@Injectable()
export class ReferenceAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(kind: ReferenceKind): Promise<Record<string, unknown>[]> {
    const args = { take: TAKE, orderBy: { name: 'asc' } } as const;
    switch (kind) {
      case 'countries':
        return this.prisma.country.findMany(args);
      case 'regions':
        return this.prisma.region.findMany(args);
      case 'positions':
        return this.prisma.position.findMany({
          take: TAKE,
          orderBy: [{ sportId: 'desc' }, { sortOrder: 'asc' }],
        });
      case 'metrics':
        return this.prisma.metricDefinition.findMany({
          take: TAKE,
          orderBy: [{ sportId: 'desc' }, { sortOrder: 'asc' }],
        });
      case 'competitions':
        return this.prisma.competition.findMany(args);
      case 'seasons':
        return (await this.prisma.season.findMany({ take: TAKE, orderBy: { startDate: 'desc' } })).map(
          (row) => ({
            ...row,
            startDate: row.startDate.toISOString().slice(0, 10),
            endDate: row.endDate.toISOString().slice(0, 10),
          }),
        );
      case 'teams':
        return this.prisma.team.findMany({ take: TAKE, orderBy: { createdAt: 'desc' } });
    }
  }

  async save(user: SessionUser, kind: ReferenceKind, id: string | null, input: unknown): Promise<void> {
    const body = parse(referenceSchemas[kind] as z.ZodType, input);
    const saved = await this.write(kind, id, body);
    await this.audit.log({
      actorId: user.id,
      action: `reference.${id ? 'update' : 'create'}`,
      entityType: kind,
      entityId: saved.id,
    });
  }

  private write(kind: ReferenceKind, id: string | null, body: unknown): Promise<{ id: string }> {
    const { prisma } = this;
    switch (kind) {
      case 'countries': {
        const data = body as Input<'countries'>;
        return id ? prisma.country.update({ where: { id }, data }) : prisma.country.create({ data });
      }
      case 'regions': {
        const data = body as Input<'regions'>;
        return id ? prisma.region.update({ where: { id }, data }) : prisma.region.create({ data });
      }
      case 'positions': {
        const data = body as Input<'positions'>;
        return id ? prisma.position.update({ where: { id }, data }) : prisma.position.create({ data });
      }
      case 'metrics': {
        const data = body as Input<'metrics'>;
        return id
          ? prisma.metricDefinition.update({ where: { id }, data })
          : prisma.metricDefinition.create({ data });
      }
      case 'competitions': {
        const data = body as Input<'competitions'>;
        return id ? prisma.competition.update({ where: { id }, data }) : prisma.competition.create({ data });
      }
      case 'seasons': {
        const { startDate, endDate, ...rest } = body as Input<'seasons'>;
        const data = { ...rest, startDate: parseDay(startDate), endDate: parseDay(endDate) };
        return id ? prisma.season.update({ where: { id }, data }) : prisma.season.create({ data });
      }
      case 'teams': {
        const data = {
          ...(body as Input<'teams'>),
          normalizedName: normalizeName((body as Input<'teams'>).name),
        };
        return id ? prisma.team.update({ where: { id }, data }) : prisma.team.create({ data });
      }
    }
  }
}
