import type { DecisionReason, VerificationCaseDto } from '@unboxtalent/shared';
import type { VerificationCase } from '../generated/prisma/client.js';

interface Records {
  career?: { id: string; team: { name: string } }[];
  statistics?: { id: string; season: { name: string }; competition: { name: string } }[];
  achievements?: { id: string; title: string }[];
}

export function toCaseDto(
  row: VerificationCase,
  records: Records = {},
  subject?: string,
): VerificationCaseDto {
  const career = records.career?.find((entry) => entry.id === row.teamHistoryId);
  const statistics = records.statistics?.find((entry) => entry.id === row.statisticsId);
  const achievement = records.achievements?.find((entry) => entry.id === row.achievementId);
  return {
    id: row.id,
    type: row.type,
    status: row.status,
    subject:
      subject ??
      career?.team.name ??
      (statistics ? `${statistics.competition.name}, ${statistics.season.name}` : undefined) ??
      achievement?.title ??
      'Your profile',
    subjectId: row.teamHistoryId ?? row.statisticsId ?? row.achievementId,
    submittedAt: row.submittedAt.toISOString(),
    decidedAt: row.decidedAt?.toISOString() ?? null,
    reasonCode: row.reasonCode as DecisionReason | null,
    decisionNote: row.decisionNote,
  };
}
