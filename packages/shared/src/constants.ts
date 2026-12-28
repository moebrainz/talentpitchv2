export const SPORTS = ['football', 'basketball'] as const;
export type SportId = (typeof SPORTS)[number];
export const SPORT_LABELS: Record<SportId, string> = { football: 'Football', basketball: 'Basketball' };
export const DEFAULT_SPORT: SportId = 'football';

/** Roles a person may choose at sign-up. ADMIN and ORG_REP can only be granted, never self-selected. */
export const SIGNUP_ROLES = ['ATHLETE', 'SCOUT', 'GUARDIAN'] as const;
export const ROLES = [...SIGNUP_ROLES, 'ORG_REP', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_LABELS: Record<Role, string> = {
  ATHLETE: 'Athlete',
  SCOUT: 'Scout or recruiter',
  GUARDIAN: 'Parent or guardian',
  ORG_REP: 'Organisation representative',
  ADMIN: 'Administrator',
};

export const ADMIN_PERMISSIONS = ['SUPPORT', 'VERIFICATION', 'MODERATION', 'SUPER'] as const;
export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number];

export const USER_STATUSES = ['ACTIVE', 'RESTRICTED', 'SUSPENDED', 'DELETED'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export const ATHLETE_STATUSES = [
  'DRAFT',
  'IN_REVIEW',
  'CHANGES_REQUIRED',
  'PUBLISHED',
  'DEACTIVATED',
  'RESTRICTED',
] as const;
export type AthleteStatus = (typeof ATHLETE_STATUSES)[number];
export const ATHLETE_STATUS_LABELS: Record<AthleteStatus, string> = {
  DRAFT: 'Draft',
  IN_REVIEW: 'In review',
  CHANGES_REQUIRED: 'Changes required',
  PUBLISHED: 'Published',
  DEACTIVATED: 'Deactivated',
  RESTRICTED: 'Restricted',
};

export const VISIBILITIES = ['PUBLIC', 'VERIFIED_SCOUTS', 'PRIVATE'] as const;
export type Visibility = (typeof VISIBILITIES)[number];
export const VISIBILITY_LABELS: Record<Visibility, string> = {
  PUBLIC: 'Anyone',
  VERIFIED_SCOUTS: 'Verified scouts only',
  PRIVATE: 'Only me',
};

/** Profile sections the athlete can hide from everyone except themselves, their guardian and reviewers. */
export const HIDEABLE_FIELDS = [
  'region',
  'city',
  'height',
  'currentTeam',
  'careerHistory',
  'statistics',
  'achievements',
  'photos',
] as const;
export type HideableField = (typeof HIDEABLE_FIELDS)[number];
export const HIDEABLE_FIELD_LABELS: Record<HideableField, string> = {
  region: 'State or region',
  city: 'City or town',
  height: 'Height and wingspan',
  currentTeam: 'Current team',
  careerHistory: 'Career history',
  statistics: 'Statistics',
  achievements: 'Achievements',
  photos: 'Photos',
};

export const VERIFICATION_STATUSES = [
  'NOT_SUBMITTED',
  'PENDING',
  'IN_REVIEW',
  'MORE_INFO_REQUIRED',
  'VERIFIED',
  'REJECTED',
  'EXPIRED',
] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];
export const VERIFICATION_STATUS_LABELS: Record<VerificationStatus, string> = {
  NOT_SUBMITTED: 'Not submitted',
  PENDING: 'Pending',
  IN_REVIEW: 'In review',
  MORE_INFO_REQUIRED: 'More information required',
  VERIFIED: 'Verified',
  REJECTED: 'Rejected',
  EXPIRED: 'Expired',
};
export const OPEN_VERIFICATION_STATUSES = ['PENDING', 'IN_REVIEW', 'MORE_INFO_REQUIRED'] as const;

export const VERIFICATION_TYPES = [
  'PROFILE_PUBLICATION',
  'ATHLETE_IDENTITY',
  'TEAM_HISTORY',
  'STATISTICS',
  'ACHIEVEMENT',
  'SCOUT_IDENTITY',
  'ORGANISATION',
] as const;
export type VerificationType = (typeof VERIFICATION_TYPES)[number];
export const VERIFICATION_TYPE_LABELS: Record<VerificationType, string> = {
  PROFILE_PUBLICATION: 'Profile publication',
  ATHLETE_IDENTITY: 'Athlete identity',
  TEAM_HISTORY: 'Career claim',
  STATISTICS: 'Statistics record',
  ACHIEVEMENT: 'Achievement',
  SCOUT_IDENTITY: 'Scout identity',
  ORGANISATION: 'Organisation',
};

export const VERIFICATION_DECISIONS = [
  'START_REVIEW',
  'APPROVE',
  'REJECT',
  'REQUEST_INFO',
  'EXPIRE',
] as const;
export type VerificationDecision = (typeof VERIFICATION_DECISIONS)[number];

export const DECISION_REASONS = [
  'EVIDENCE_CONFIRMED',
  'EVIDENCE_UNCLEAR',
  'EVIDENCE_MISSING',
  'DETAILS_DO_NOT_MATCH',
  'SOURCE_NOT_TRUSTED',
  'POLICY_BREACH',
  'SAFEGUARDING_CONCERN',
  'NEEDS_RENEWAL',
  'OTHER',
] as const;
export type DecisionReason = (typeof DECISION_REASONS)[number];
export const DECISION_REASON_LABELS: Record<DecisionReason, string> = {
  EVIDENCE_CONFIRMED: 'Evidence confirmed',
  EVIDENCE_UNCLEAR: 'Evidence is unclear or unreadable',
  EVIDENCE_MISSING: 'Evidence is missing',
  DETAILS_DO_NOT_MATCH: 'Details do not match the evidence',
  SOURCE_NOT_TRUSTED: 'Source could not be trusted',
  POLICY_BREACH: 'Breaks platform policy',
  SAFEGUARDING_CONCERN: 'Safeguarding concern',
  NEEDS_RENEWAL: 'Needs renewal',
  OTHER: 'Other (see note)',
};

export const AGE_BANDS = ['U15', 'U17', 'U20', 'U23', 'SENIOR'] as const;
export type AgeBand = (typeof AGE_BANDS)[number];
export const AGE_BAND_LABELS: Record<AgeBand, string> = {
  U15: 'Under 15',
  U17: 'Under 17',
  U20: 'Under 20',
  U23: 'Under 23',
  SENIOR: '23 and over',
};
/** Inclusive age range of each band, in whole years. */
export const AGE_BAND_RANGES: Record<AgeBand, { min: number; max: number }> = {
  U15: { min: 0, max: 14 },
  U17: { min: 15, max: 16 },
  U20: { min: 17, max: 19 },
  U23: { min: 20, max: 22 },
  SENIOR: { min: 23, max: 120 },
};

export const FEET = ['LEFT', 'RIGHT', 'BOTH'] as const;
export type Foot = (typeof FEET)[number];
export const HANDS = ['LEFT', 'RIGHT'] as const;
export type Hand = (typeof HANDS)[number];
export const SIDE_LABELS = { LEFT: 'Left', RIGHT: 'Right', BOTH: 'Both' } as const;

export const TEAM_TYPES = ['CLUB', 'ACADEMY', 'COMMUNITY', 'SCHOOL', 'REPRESENTATIVE'] as const;
export type TeamType = (typeof TEAM_TYPES)[number];
export const TEAM_TYPE_LABELS: Record<TeamType, string> = {
  CLUB: 'Club',
  ACADEMY: 'Academy',
  COMMUNITY: 'Community team',
  SCHOOL: 'School team',
  REPRESENTATIVE: 'State or national team',
};

export const COMPETITION_LEVELS = [
  'GRASSROOTS',
  'SCHOOL',
  'ACADEMY',
  'STATE',
  'NATIONAL',
  'PROFESSIONAL',
  'INTERNATIONAL',
] as const;
export type CompetitionLevel = (typeof COMPETITION_LEVELS)[number];
export const COMPETITION_LEVEL_LABELS: Record<CompetitionLevel, string> = {
  GRASSROOTS: 'Grassroots',
  SCHOOL: 'School',
  ACADEMY: 'Academy or youth',
  STATE: 'State',
  NATIONAL: 'National',
  PROFESSIONAL: 'Professional',
  INTERNATIONAL: 'International',
};

export const STAT_SOURCES = [
  'SELF_REPORTED',
  'MATCH_REPORT',
  'TEAM_RECORD',
  'COMPETITION_RECORD',
  'MEDIA_REPORT',
] as const;
export type StatSource = (typeof STAT_SOURCES)[number];
export const STAT_SOURCE_LABELS: Record<StatSource, string> = {
  SELF_REPORTED: 'Athlete’s own record',
  MATCH_REPORT: 'Match report',
  TEAM_RECORD: 'Team record',
  COMPETITION_RECORD: 'Competition record',
  MEDIA_REPORT: 'Media report',
};

export const ORGANISATION_TYPES = [
  'CLUB',
  'ACADEMY',
  'FEDERATION',
  'AGENCY',
  'SCHOOL',
  'INDEPENDENT',
  'OTHER',
] as const;
export type OrganisationType = (typeof ORGANISATION_TYPES)[number];
export const ORGANISATION_TYPE_LABELS: Record<OrganisationType, string> = {
  CLUB: 'Club',
  ACADEMY: 'Academy',
  FEDERATION: 'Federation or association',
  AGENCY: 'Scouting agency',
  SCHOOL: 'School or university',
  INDEPENDENT: 'Independent scouting practice',
  OTHER: 'Other',
};

export const CONNECTION_PURPOSES = ['ASSESSMENT', 'TRIAL', 'ACADEMY_PLACE', 'INFORMATION', 'OTHER'] as const;
export type ConnectionPurpose = (typeof CONNECTION_PURPOSES)[number];
export const CONNECTION_PURPOSE_LABELS: Record<ConnectionPurpose, string> = {
  ASSESSMENT: 'Arrange an assessment',
  TRIAL: 'Discuss a trial',
  ACADEMY_PLACE: 'Discuss an academy place',
  INFORMATION: 'Ask for more information',
  OTHER: 'Something else',
};

export const CONNECTION_STATUSES = [
  'PENDING',
  'ACCEPTED',
  'DECLINED',
  'WITHDRAWN',
  'EXPIRED',
  'REPORTED',
] as const;
export type ConnectionStatus = (typeof CONNECTION_STATUSES)[number];
export const CONNECTION_STATUS_LABELS: Record<ConnectionStatus, string> = {
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  DECLINED: 'Declined',
  WITHDRAWN: 'Withdrawn',
  EXPIRED: 'Expired',
  REPORTED: 'Reported',
};
export const GUARDIAN_DECISIONS = ['NOT_REQUIRED', 'PENDING', 'APPROVED', 'DECLINED'] as const;
export type GuardianDecision = (typeof GUARDIAN_DECISIONS)[number];

export const CONSENT_STATUSES = ['PENDING', 'GRANTED', 'DECLINED', 'WITHDRAWN'] as const;
export type ConsentStatus = (typeof CONSENT_STATUSES)[number];
export const CONSENT_STATUS_LABELS: Record<ConsentStatus, string> = {
  PENDING: 'Waiting for guardian',
  GRANTED: 'Consent given',
  DECLINED: 'Consent declined',
  WITHDRAWN: 'Consent withdrawn',
};
export const GUARDIAN_RELATIONSHIPS = ['PARENT', 'LEGAL_GUARDIAN', 'OTHER_CARER'] as const;
export type GuardianRelationshipType = (typeof GUARDIAN_RELATIONSHIPS)[number];
export const GUARDIAN_RELATIONSHIP_LABELS: Record<GuardianRelationshipType, string> = {
  PARENT: 'Parent',
  LEGAL_GUARDIAN: 'Legal guardian',
  OTHER_CARER: 'Other carer with legal responsibility',
};
/** Bump whenever the consent or media-rights wording shown to people changes. */
export const CONSENT_VERSION = '2026-12-draft-1';

export const MODERATION_STATES = ['PENDING', 'APPROVED', 'REJECTED'] as const;
export type ModerationState = (typeof MODERATION_STATES)[number];
export const MODERATION_STATE_LABELS: Record<ModerationState, string> = {
  PENDING: 'Awaiting review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};
export const VIDEO_PROVIDERS = ['YOUTUBE', 'VIMEO'] as const;
export type VideoProvider = (typeof VIDEO_PROVIDERS)[number];

/** Vercel refuses requests over 4.5 MB before they reach the API, so both limits stay below that. */
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_DOCUMENT_BYTES = 4 * 1024 * 1024;
export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const DOCUMENT_MIME_TYPES = ['application/pdf', ...IMAGE_MIME_TYPES] as const;

export const REPORT_CATEGORIES = [
  'SAFEGUARDING',
  'IMPERSONATION',
  'SCAM',
  'HARASSMENT',
  'INACCURATE',
  'INAPPROPRIATE_CONTENT',
  'CORRECTION_REQUEST',
  'APPEAL',
  'OTHER',
] as const;
export type ReportCategory = (typeof REPORT_CATEGORIES)[number];
export const REPORT_CATEGORY_LABELS: Record<ReportCategory, string> = {
  SAFEGUARDING: 'A child may be at risk',
  IMPERSONATION: 'Fake or impersonated account',
  SCAM: 'Recruitment scam or request for money',
  HARASSMENT: 'Harassment or abuse',
  INACCURATE: 'False or inaccurate information',
  INAPPROPRIATE_CONTENT: 'Inappropriate photo or video',
  CORRECTION_REQUEST: 'Correct or remove my information',
  APPEAL: 'Appeal a decision',
  OTHER: 'Something else',
};
export const REPORT_SUBJECTS = ['ATHLETE', 'SCOUT', 'MEDIA', 'CONNECTION', 'ACCOUNT'] as const;
export type ReportSubject = (typeof REPORT_SUBJECTS)[number];
export const REPORT_STATUSES = ['OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];
export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  OPEN: 'Open',
  IN_REVIEW: 'In review',
  RESOLVED: 'Resolved',
  DISMISSED: 'Dismissed',
};

export const DISCOVERY_SORTS = ['updated', 'completeness', 'newest', 'name'] as const;
export type DiscoverySort = (typeof DISCOVERY_SORTS)[number];
export const DISCOVERY_SORT_LABELS: Record<DiscoverySort, string> = {
  updated: 'Recently updated',
  completeness: 'Most complete profile',
  newest: 'Newest on the platform',
  name: 'Name, A to Z',
};
export const MAX_COMPARE = 4;
export const PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 48;
