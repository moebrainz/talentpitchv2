import { Injectable } from '@nestjs/common';
import type {
  AdminReportDto,
  adminReportQuery,
  Paged,
  reportSchema,
  reportUpdateSchema,
} from '@unboxtalent/shared';
import type { z } from 'zod';
import { conflict, invalid, notFound } from '../common/errors.js';
import { paged, skipTake } from '../common/util.js';
import type { Prisma } from '../generated/prisma/client.js';
import { AccessService, type SessionUser } from '../platform/access.service.js';
import { AuditService } from '../platform/audit.service.js';
import { NotificationsService } from '../platform/notifications.service.js';
import { PrismaService } from '../prisma.js';

const PAGE_SIZE = 20;

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly access: AccessService,
    private readonly audit: AuditService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Anyone can report, signed in or not. */
  async create(user: SessionUser | undefined, body: z.infer<typeof reportSchema>): Promise<void> {
    if (!user && !body.email) throw invalid('email', 'Enter your email so we can follow up, or sign in.');
    const data: Prisma.ReportUncheckedCreateInput = {
      reporterId: user?.id,
      reporterEmail: user ? null : body.email,
      subjectType: body.subjectType,
      category: body.category,
      description: body.description,
    };
    if (body.subjectType === 'ACCOUNT') {
      data.subjectUserId = user?.id;
    } else if (body.subjectType === 'ATHLETE') {
      const athlete = await this.prisma.athlete.findFirst({
        where: {
          AND: [
            { publicId: body.subjectId ?? '' },
            await this.access.visibleTo(await this.access.viewer(user)),
          ],
        },
      });
      if (!athlete)
        throw invalid(
          'subjectId',
          'We could not find that profile. Check the ID, or describe it below and choose “Something else”.',
        );
      Object.assign(data, { athleteId: athlete.id, subjectUserId: athlete.userId });
    } else if (body.subjectType === 'SCOUT') {
      const scout = await this.prisma.scoutProfile.findUnique({ where: { publicId: body.subjectId ?? '' } });
      if (!scout) throw invalid('subjectId', 'We could not find that scout.');
      data.subjectUserId = scout.userId;
    } else {
      throw invalid('subjectType', 'Report this from the page it appears on.');
    }
    const report = await this.prisma.report.create({ data });
    await this.audit.log({
      actorId: user?.id ?? null,
      action: 'report.create',
      entityType: 'Report',
      entityId: report.id,
      metadata: { category: body.category },
    });
  }

  async list(query: z.infer<typeof adminReportQuery>): Promise<Paged<AdminReportDto>> {
    const where: Prisma.ReportWhereInput = {
      status: query.status ?? { in: ['OPEN', 'IN_REVIEW'] },
      category: query.category,
    };
    const [rows, total] = await Promise.all([
      this.prisma.report.findMany({
        where,
        include: {
          reporter: { select: { name: true } },
          assignee: { select: { name: true } },
          subjectUser: { select: { name: true } },
          athlete: { select: { displayName: true, publicId: true } },
        },
        // The enum lists SAFEGUARDING first, so child-safety reports are always at the top.
        orderBy: [{ category: 'asc' }, { createdAt: 'asc' }],
        ...skipTake(query.page, PAGE_SIZE),
      }),
      this.prisma.report.count({ where }),
    ]);
    const items = rows.map((row) => ({
      id: row.id,
      subjectType: row.subjectType,
      subjectLabel: row.athlete?.displayName ?? row.subjectUser?.name ?? 'Not specified',
      subjectHref: row.athlete ? `/admin/athletes/${row.athlete.publicId}` : null,
      subjectUserId: row.subjectUserId,
      category: row.category,
      description: row.description,
      status: row.status,
      reporter: row.reporter?.name ?? row.reporterEmail ?? 'Anonymous',
      assignee: row.assignee?.name ?? null,
      resolutionNote: row.resolutionNote,
      createdAt: row.createdAt.toISOString(),
      resolvedAt: row.resolvedAt?.toISOString() ?? null,
    }));
    return paged(items, total, query.page, PAGE_SIZE);
  }

  async update(moderator: SessionUser, id: string, body: z.infer<typeof reportUpdateSchema>): Promise<void> {
    const row = await this.prisma.report.findUnique({ where: { id } });
    if (!row) throw notFound('That report');
    if (row.subjectUserId === moderator.id && row.reporterId !== moderator.id)
      throw conflict('You cannot handle a report about yourself.');
    const closed = body.status === 'RESOLVED' || body.status === 'DISMISSED';
    await this.prisma.$transaction(async (tx) => {
      await tx.report.update({
        where: { id },
        data: {
          status: body.status,
          resolutionNote: body.note ?? row.resolutionNote,
          resolvedAt: closed ? new Date() : null,
          ...((body.assignToMe || !row.assigneeId) && { assigneeId: moderator.id }),
        },
      });
      await this.audit.log(
        {
          actorId: moderator.id,
          action: 'report.update',
          entityType: 'Report',
          entityId: id,
          metadata: { from: row.status, to: body.status, reason: body.note },
        },
        tx,
      );
      if (closed && row.reporterId) {
        const appeal = row.category === 'APPEAL';
        await this.notifications.notify(
          row.reporterId,
          {
            title: appeal ? 'Your appeal has been decided' : 'We have reviewed your report',
            body: appeal
              ? body.note!
              : 'Thank you. We looked into it and acted where our policies required it. We cannot share details about other people.',
            href: '/account',
          },
          tx,
        );
      }
    });
  }
}
