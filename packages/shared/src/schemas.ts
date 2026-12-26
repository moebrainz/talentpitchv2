import { z } from 'zod';
import * as c from './constants.js';
import { containsContactDetails } from './contact.js';
import { parseVideoUrl } from './video.js';

const text = (min: number, max: number, label: string) =>
  z
    .string()
    .trim()
    .min(min, min === 1 ? `${label} is required` : `${label} must be at least ${min} characters`)
    .max(max, `${label} must be ${max} characters or fewer`);

/** Free text other people can read. Contact details are refused so contact stays in reviewed requests. */
const publicText = (min: number, max: number, label: string) =>
  text(min, max, label).refine((value) => !containsContactDetails(value), {
    message: `${label} cannot include phone numbers, email addresses, links or social handles`,
  });

const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' || value === undefined ? null : value), schema.nullable());

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a date')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
  }, 'Enter a real date');
const pastDate = isoDate.refine(
  (value) => new Date(`${value}T00:00:00Z`) <= new Date(),
  'The date cannot be in the future',
);
const id = z.uuid('Choose an option');
const httpUrl = z
  .url({ protocol: /^https?$/, message: 'Enter a full web address, starting with https://' })
  .max(500);
const password = z.string().min(10, 'Use at least 10 characters').max(128, 'Use 128 characters or fewer');
const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address').max(254));
const bool = z.union([z.boolean(), z.enum(['true', 'false']).transform((value) => value === 'true')]);
const mustAgree = (message: string) => z.literal(true, { error: message });
const page = z.coerce.number().int().min(1).max(1000).default(1);

export const sportSchema = z.enum(c.SPORTS);

// ---- Accounts ----
export const registerSchema = z.object({
  name: text(2, 80, 'Name'),
  email,
  password,
  role: z.enum(c.SIGNUP_ROLES, { error: 'Choose how you will use unboxtalent' }),
  acceptTerms: mustAgree('You need to accept the terms to continue'),
});
export const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password').max(128) });
export const emailSchema = z.object({ email });
export const tokenSchema = z.object({ token: z.string().min(1).max(2000) });
export const resetPasswordSchema = z.object({ token: z.string().min(1).max(500), password });
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password').max(128),
  newPassword: password,
});
export const updateMeSchema = z.object({ name: text(2, 80, 'Name') });
export const deleteAccountSchema = z.object({ password: z.string().min(1, 'Enter your password').max(128) });

// ---- Athletes ----
export const createAthleteSchema = z.object({
  displayName: publicText(2, 60, 'Display name'),
  dateOfBirth: pastDate,
  sport: sportSchema,
  countryId: id,
  regionId: optional(id),
});
export const updateAthleteSchema = z
  .object({
    displayName: publicText(2, 60, 'Display name'),
    bio: optional(publicText(1, 800, 'Biography')),
    countryId: id,
    regionId: optional(id),
    city: optional(publicText(1, 80, 'City')),
    primarySport: sportSchema,
  })
  .partial();
export const privacySchema = z.object({
  visibility: z.enum(c.VISIBILITIES),
  hiddenFields: z.array(z.enum(c.HIDEABLE_FIELDS)).max(c.HIDEABLE_FIELDS.length),
});
const height = optional(
  z.coerce.number().int().min(100, 'Enter height in centimetres').max(250, 'Enter height in centimetres'),
);
const positions = {
  primaryPositionId: id,
  secondaryPositionIds: z.array(id).max(3, 'Choose up to 3 other positions').default([]),
};
const distinctPositions = (value: { primaryPositionId: string; secondaryPositionIds: string[] }) =>
  !value.secondaryPositionIds.includes(value.primaryPositionId) &&
  new Set(value.secondaryPositionIds).size === value.secondaryPositionIds.length;
const distinctMessage = { message: 'Each position can only be chosen once', path: ['secondaryPositionIds'] };
export const footballProfileSchema = z
  .strictObject({
    ...positions,
    preferredFoot: z.enum(c.FEET, { error: 'Choose a preferred foot' }),
    heightCm: height,
  })
  .refine(distinctPositions, distinctMessage);
export const basketballProfileSchema = z
  .strictObject({
    ...positions,
    shootingHand: optional(z.enum(c.HANDS)),
    heightCm: height,
    wingspanCm: optional(
      z.coerce
        .number()
        .int()
        .min(100, 'Enter wingspan in centimetres')
        .max(270, 'Enter wingspan in centimetres'),
    ),
  })
  .refine(distinctPositions, distinctMessage);

const teamRef = z.object({
  name: publicText(2, 100, 'Team name'),
  type: z.enum(c.TEAM_TYPES),
  countryId: id,
});
export const teamHistorySchema = z
  .object({
    sport: sportSchema,
    team: teamRef,
    role: optional(publicText(1, 60, 'Role')),
    startDate: pastDate,
    endDate: optional(isoDate),
  })
  .refine((value) => !value.endDate || value.endDate >= value.startDate, {
    message: 'The end date must be after the start date',
    path: ['endDate'],
  });
export const statisticsSchema = z.object({
  sport: sportSchema,
  seasonId: id,
  competitionId: id,
  team: teamRef,
  sourceType: z.enum(c.STAT_SOURCES),
  sourceReference: optional(text(1, 300, 'Source')),
  context: optional(publicText(1, 300, 'Notes')),
  values: z
    .record(z.string().max(40), z.coerce.number().min(0))
    .refine((v) => Object.keys(v).length > 0, 'Enter at least one figure'),
});
export const achievementSchema = z.object({
  sport: sportSchema,
  title: publicText(2, 120, 'Title'),
  issuer: optional(publicText(1, 120, 'Awarded by')),
  year: z.coerce
    .number()
    .int()
    .min(1970)
    .max(new Date().getUTCFullYear() + 1),
  description: optional(publicText(1, 300, 'Description')),
});

// ---- Media ----
const rights = mustAgree('Confirm that you have the right to share this');
export const videoSchema = z.object({
  sport: sportSchema,
  url: z
    .string()
    .max(500)
    .refine((value) => parseVideoUrl(value) !== null, 'Use a YouTube or Vimeo video link'),
  title: publicText(2, 100, 'Title'),
  description: optional(publicText(1, 400, 'Description')),
  eventDate: optional(pastDate),
  competitionName: optional(publicText(1, 120, 'Competition')),
  rightsConfirmed: rights,
});
export const photoSchema = z.object({
  purpose: z.enum(['PROFILE_PHOTO', 'GALLERY']),
  title: optional(publicText(1, 100, 'Caption')),
  rightsConfirmed: z.literal('true', { error: 'Confirm that you have the right to share this' }),
});

// ---- Guardians ----
export const inviteGuardianSchema = z.object({
  name: text(2, 80, 'Guardian’s name'),
  email,
  relationship: z.enum(c.GUARDIAN_RELATIONSHIPS),
});
export const guardianDecisionSchema = z.discriminatedUnion('decision', [
  z.object({
    decision: z.literal('GRANT'),
    confirmResponsibility: mustAgree('Confirm that you have legal responsibility for this athlete'),
    confirmProcessing: mustAgree('Confirm that you agree to the profile being created'),
    allowPublicProfile: z.boolean().default(false),
    allowConnectionRequests: z.boolean().default(false),
  }),
  z.object({ decision: z.literal('DECLINE') }),
]);
export const guardianPermissionsSchema = z.object({
  allowPublicProfile: z.boolean(),
  allowConnectionRequests: z.boolean(),
});

// ---- Verification ----
export const submitVerificationSchema = z
  .object({
    type: z.enum(['ATHLETE_IDENTITY', 'TEAM_HISTORY', 'STATISTICS', 'ACHIEVEMENT']),
    subjectId: optional(id),
    note: optional(text(1, 1000, 'Note')),
    evidenceUrl: optional(httpUrl),
    evidenceIds: z.array(id).max(5).default([]),
  })
  .refine((v) => v.type === 'ATHLETE_IDENTITY' || v.subjectId, {
    message: 'Choose the record to verify',
    path: ['subjectId'],
  })
  .refine((v) => v.evidenceUrl || v.evidenceIds.length > 0, {
    message: 'Add a document or a link that supports your claim',
    path: ['evidenceIds'],
  });
export const scoutVerificationSchema = z.object({
  note: optional(text(1, 1000, 'Note')),
  evidenceUrl: optional(httpUrl),
  evidenceIds: z.array(id).min(1, 'Upload at least one identity document').max(5),
});
export const reviewDecisionSchema = z
  .object({
    decision: z.enum(c.VERIFICATION_DECISIONS),
    reasonCode: z.enum(c.DECISION_REASONS).optional(),
    note: optional(text(1, 1000, 'Note')),
    internalNote: optional(text(1, 2000, 'Internal note')),
  })
  .refine((v) => v.decision === 'START_REVIEW' || v.reasonCode, {
    message: 'Choose a reason',
    path: ['reasonCode'],
  })
  .refine((v) => !['REJECT', 'REQUEST_INFO'].includes(v.decision) || v.note, {
    message: 'Explain what the person needs to know or do',
    path: ['note'],
  });

// ---- Scouts ----
export const scoutProfileSchema = z.object({
  fullName: text(2, 80, 'Full name'),
  jobTitle: publicText(2, 80, 'Job title'),
  bio: optional(publicText(1, 600, 'About')),
  countryId: id,
  sports: z.array(sportSchema).min(1, 'Choose at least one sport'),
  organisation: z.object({
    name: text(2, 120, 'Organisation name'),
    type: z.enum(c.ORGANISATION_TYPES),
    countryId: id,
    website: optional(httpUrl),
  }),
});

const csv = <T extends z.ZodType>(item: T) =>
  z.preprocess((value) => {
    if (value === undefined || value === '') return undefined;
    return Array.isArray(value) ? value : String(value).split(',').filter(Boolean);
  }, z.array(item).max(20).optional());
const blank = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

export const publicSearchSchema = z.object({
  sport: blank(sportSchema).transform((value) => value ?? c.DEFAULT_SPORT),
  q: blank(z.string().trim().max(80)),
  country: blank(id),
  region: blank(id),
  ageBand: csv(z.enum(c.AGE_BANDS)),
  position: csv(z.string().max(8)),
  hasVideo: blank(bool),
  sort: blank(z.enum(c.DISCOVERY_SORTS)).transform((value) => value ?? 'updated'),
  page,
  pageSize: z.coerce.number().int().min(1).max(c.MAX_PAGE_SIZE).default(c.PAGE_SIZE),
});
export const discoverSchema = publicSearchSchema.extend({
  foot: blank(z.enum(c.FEET)),
  hand: blank(z.enum(c.HANDS)),
  minHeight: blank(z.coerce.number().int().min(100).max(250)),
  maxHeight: blank(z.coerce.number().int().min(100).max(250)),
  team: blank(z.string().trim().max(80)),
  level: csv(z.enum(c.COMPETITION_LEVELS)),
  verified: csv(z.enum(['ATHLETE_IDENTITY', 'TEAM_HISTORY', 'STATISTICS'])),
  metric: blank(z.string().max(40)),
  metricMin: blank(z.coerce.number().min(0).max(100000)),
});
export type PublicSearch = z.infer<typeof publicSearchSchema>;
export type DiscoverSearch = z.infer<typeof discoverSchema>;

export const shortlistSchema = z.object({ name: text(1, 80, 'Name') });
export const shortlistAthleteSchema = z.object({
  athleteId: z.string().max(20),
  note: optional(text(1, 500, 'Note')),
});
export const comparisonSchema = z.object({
  name: text(1, 80, 'Name'),
  sport: sportSchema,
  athleteIds: z
    .array(z.string().max(20))
    .min(2, 'Choose at least 2 athletes')
    .max(c.MAX_COMPARE, `Choose up to ${c.MAX_COMPARE} athletes`)
    .refine((v) => new Set(v).size === v.length, 'Each athlete can only be chosen once'),
});
export const evaluationNoteSchema = z.object({
  body: text(1, 4000, 'Note'),
  sharedWithOrganisation: z.boolean().default(false),
});

// ---- Connections ----
export const createConnectionSchema = z.object({
  athleteId: z.string().max(20),
  purpose: z.enum(c.CONNECTION_PURPOSES),
  message: publicText(20, 1000, 'Message'),
});
export const connectionActionSchema = z
  .object({
    action: z.enum(['ACCEPT', 'DECLINE', 'WITHDRAW', 'GUARDIAN_APPROVE', 'GUARDIAN_DECLINE', 'REPORT']),
    message: optional(text(1, 500, 'Message')),
    shareEmail: z.boolean().default(false),
  })
  .refine((v) => v.action !== 'REPORT' || v.message, { message: 'Tell us what happened', path: ['message'] });

export const connectionQuery = z.object({ direction: blank(z.enum(['SENT', 'RECEIVED', 'GUARDIAN'])), page });

// ---- Reports ----
export const reportSchema = z.object({
  subjectType: z.enum(c.REPORT_SUBJECTS),
  subjectId: optional(z.string().max(60)),
  category: z.enum(c.REPORT_CATEGORIES, { error: 'Choose what is wrong' }),
  description: text(10, 2000, 'Description'),
  email: optional(email),
});
export const reportUpdateSchema = z
  .object({
    status: z.enum(c.REPORT_STATUSES),
    note: optional(text(1, 2000, 'Note')),
    assignToMe: z.boolean().default(false),
  })
  .refine((v) => !['RESOLVED', 'DISMISSED'].includes(v.status) || v.note, {
    message: 'Record what you decided and why',
    path: ['note'],
  });

// ---- Administration ----
const reason = text(5, 1000, 'Reason');
export const pageSchema = z.object({ page });
export const adminUserQuery = z.object({
  q: blank(z.string().trim().max(120)),
  role: blank(z.enum(c.ROLES)),
  status: blank(z.enum(c.USER_STATUSES)),
  page,
});
export const adminAthleteQuery = z.object({
  q: blank(z.string().trim().max(120)),
  status: blank(z.enum(c.ATHLETE_STATUSES)),
  sport: blank(sportSchema),
  page,
});
export const adminVerificationQuery = z.object({
  type: csv(z.enum(c.VERIFICATION_TYPES)),
  status: blank(z.enum(c.VERIFICATION_STATUSES)),
  open: blank(bool),
  page,
});
export const adminMediaQuery = z.object({ state: blank(z.enum(c.MODERATION_STATES)), page });
export const adminReportQuery = z.object({
  status: blank(z.enum(c.REPORT_STATUSES)),
  category: blank(z.enum(c.REPORT_CATEGORIES)),
  page,
});
export const adminAuditQuery = z.object({
  action: blank(z.string().trim().max(60)),
  entityId: blank(z.string().trim().max(60)),
  page,
});
export const adminOrganisationQuery = z.object({
  q: blank(z.string().trim().max(120)),
  status: blank(z.enum(c.VERIFICATION_STATUSES)),
  page,
});
export const userStatusSchema = z.object({ status: z.enum(['ACTIVE', 'RESTRICTED', 'SUSPENDED']), reason });
export const adminPermissionsSchema = z.object({
  permissions: z.array(z.enum(c.ADMIN_PERMISSIONS)).max(c.ADMIN_PERMISSIONS.length),
  reason,
});
export const athleteAdminSchema = z.object({
  action: z.enum(['FEATURE', 'UNFEATURE', 'RESTRICT', 'RESTORE']),
  reason,
});
export const correctBirthDateSchema = z.object({ dateOfBirth: pastDate, reason });
export const mediaModerationSchema = z
  .object({ state: z.enum(['APPROVED', 'REJECTED']), reason: optional(text(1, 500, 'Reason')) })
  .refine((v) => v.state === 'APPROVED' || v.reason, { message: 'Give a reason', path: ['reason'] });

export const settingsSchema = z
  .object({
    minimumAge: z.coerce.number().int().min(6).max(18),
    adultAge: z.coerce.number().int().min(16).max(21),
    allowMultipleSports: z.boolean(),
    connectionExpiryDays: z.coerce.number().int().min(3).max(90),
    scoutVerificationMonths: z.coerce.number().int().min(1).max(36),
    deletionGraceDays: z.coerce.number().int().min(0).max(90),
    announcement: z.string().trim().max(200),
  })
  .refine((v) => v.minimumAge < v.adultAge, {
    message: 'Must be lower than the adult age',
    path: ['minimumAge'],
  });
export type PlatformSettings = z.infer<typeof settingsSchema>;
/** Placeholder policy values. They need sign-off from qualified privacy and safeguarding reviewers. */
export const DEFAULT_SETTINGS: PlatformSettings = {
  minimumAge: 13,
  adultAge: 18,
  allowMultipleSports: true,
  connectionExpiryDays: 21,
  scoutVerificationMonths: 12,
  deletionGraceDays: 30,
  announcement: '',
};

const name = text(1, 120, 'Name');
const active = z.boolean().default(true);
export const REFERENCE_KINDS = [
  'countries',
  'regions',
  'positions',
  'metrics',
  'competitions',
  'seasons',
  'teams',
] as const;
export type ReferenceKind = (typeof REFERENCE_KINDS)[number];
export const referenceSchemas = {
  countries: z.object({
    name,
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{2}$/, 'Use the 2-letter code'),
    active,
  }),
  regions: z.object({ name, countryId: id, active }),
  positions: z.object({
    name,
    sportId: sportSchema,
    code: z.string().trim().toUpperCase().min(1).max(4),
    group: text(1, 40, 'Group'),
    sortOrder: z.coerce.number().int().min(0).max(999),
    active,
  }),
  metrics: z.object({
    name,
    sportId: sportSchema,
    key: z
      .string()
      .regex(/^[a-z][A-Za-z0-9]{1,39}$/, 'Use letters and numbers, starting with a lower-case letter'),
    shortLabel: text(1, 8, 'Short label'),
    valueType: z.enum(['INTEGER', 'DECIMAL', 'PERCENT']),
    maxValue: z.coerce.number().min(1).max(1000000),
    sortOrder: z.coerce.number().int().min(0).max(999),
    active,
  }),
  competitions: z.object({
    name,
    sportId: sportSchema,
    organiser: optional(text(1, 120, 'Organiser')),
    countryId: optional(id),
    level: z.enum(c.COMPETITION_LEVELS),
    active,
  }),
  seasons: z
    .object({ name, startDate: isoDate, endDate: isoDate, active })
    .refine((v) => v.endDate > v.startDate, { message: 'Must be after the start date', path: ['endDate'] }),
  teams: z.object({ name, type: z.enum(c.TEAM_TYPES), sportId: sportSchema, countryId: id, active }),
} satisfies Record<ReferenceKind, z.ZodType>;
