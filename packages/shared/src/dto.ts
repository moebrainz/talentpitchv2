import type * as c from './constants.js';

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
export interface ApiErrorBody {
  statusCode: number;
  code: string;
  message: string;
  fieldErrors?: Record<string, string>;
  requestId?: string;
}
export interface NamedRef {
  id: string;
  name: string;
}

export interface CountryDto extends NamedRef {
  code: string;
  regions: NamedRef[];
}
export interface PositionDto extends NamedRef {
  code: string;
  group: string;
  mapX: number | null;
  mapY: number | null;
}
export interface MetricDto extends NamedRef {
  key: string;
  shortLabel: string;
  valueType: 'INTEGER' | 'DECIMAL' | 'PERCENT';
  maxValue: number;
}
export interface CompetitionDto extends NamedRef {
  level: c.CompetitionLevel;
}
export interface SportReferenceDto {
  id: c.SportId;
  name: string;
  positions: PositionDto[];
  metrics: MetricDto[];
  competitions: CompetitionDto[];
}
export interface ReferenceDto {
  countries: CountryDto[];
  sports: SportReferenceDto[];
  seasons: NamedRef[];
  policy: { minimumAge: number; adultAge: number; allowMultipleSports: boolean };
  announcement: string;
}

export interface MeDto {
  id: string;
  name: string;
  email: string;
  status: c.UserStatus;
  statusReason: string | null;
  roles: c.Role[];
  adminPermissions: c.AdminPermission[];
  deletionRequestedAt: string | null;
  unreadNotifications: number;
  onboarded: boolean;
  scoutAccess: boolean;
}

export interface PhotoDto {
  id: string;
  url: string;
  thumbUrl: string;
  title: string | null;
}
export interface VideoDto {
  id: string;
  sport: c.SportId;
  provider: c.VideoProvider;
  providerId: string;
  title: string;
  description: string | null;
  eventDate: string | null;
  competitionName: string | null;
}
/** Each label names the one thing that was checked. There is no overall "verified" flag. */
export interface VerificationLabels {
  identity: boolean;
  verifiedCareerRecords: number;
  verifiedStatistics: number;
}
export interface AthleteCardDto {
  publicId: string;
  displayName: string;
  sport: c.SportId;
  ageBand: c.AgeBand;
  position: PositionDto | null;
  country: string;
  region: string | null;
  team: string | null;
  photoUrl: string | null;
  hasVideo: boolean;
  verification: VerificationLabels;
  isSample: boolean;
  updatedAt: string;
}
export interface CareerDto {
  id: string;
  sport: c.SportId;
  teamName: string;
  teamType: c.TeamType;
  role: string | null;
  startDate: string;
  endDate: string | null;
  verification: c.VerificationStatus;
}
export interface StatisticsDto {
  id: string;
  sport: c.SportId;
  season: string;
  competition: string;
  competitionLevel: c.CompetitionLevel;
  teamName: string;
  sourceType: c.StatSource;
  sourceReference: string | null;
  context: string | null;
  values: {
    key: string;
    name: string;
    shortLabel: string;
    valueType: MetricDto['valueType'];
    value: number;
  }[];
  verification: c.VerificationStatus;
  submittedAt: string;
  reviewedAt: string | null;
}
export interface AchievementDto {
  id: string;
  sport: c.SportId;
  title: string;
  issuer: string | null;
  year: number;
  description: string | null;
  verification: c.VerificationStatus;
}
export interface SportProfileDto {
  sport: c.SportId;
  isPrimary: boolean;
  primaryPosition: PositionDto | null;
  secondaryPositions: PositionDto[];
  heightCm: number | null;
  preferredFoot: c.Foot | null;
  shootingHand: c.Hand | null;
  wingspanCm: number | null;
}
export interface AthleteProfileDto {
  publicId: string;
  displayName: string;
  bio: string | null;
  ageBand: c.AgeBand;
  country: string;
  region: string | null;
  city: string | null;
  photoUrl: string | null;
  sports: SportProfileDto[];
  currentTeams: { sport: c.SportId; teamName: string; verification: c.VerificationStatus }[];
  career: CareerDto[];
  statistics: StatisticsDto[];
  achievements: AchievementDto[];
  videos: VideoDto[];
  photos: PhotoDto[];
  verification: VerificationLabels;
  isSample: boolean;
  updatedAt: string;
  viewer: {
    kind: 'PUBLIC' | 'SCOUT' | 'OWNER' | 'GUARDIAN' | 'ADMIN';
    contact:
      'SIGN_IN' | 'NOT_AVAILABLE' | 'AVAILABLE' | 'AVAILABLE_VIA_GUARDIAN' | 'OPEN_REQUEST' | 'CONNECTED';
  };
}

export interface CompletionItem {
  key: string;
  label: string;
  done: boolean;
  required: boolean;
  section: 'profile' | 'career' | 'statistics' | 'media' | 'verification' | 'privacy';
}
export interface GuardianLinkDto {
  status: c.ConsentStatus;
  name: string;
  email: string;
  relationship: c.GuardianRelationshipType;
  allowPublicProfile: boolean;
  allowConnectionRequests: boolean;
  decidedAt: string | null;
}
export interface ManagedMediaDto {
  id: string;
  type: 'PHOTO' | 'VIDEO';
  purpose: string;
  title: string | null;
  url: string | null;
  thumbUrl: string | null;
  video: { provider: c.VideoProvider; id: string } | null;
  moderation: c.ModerationState;
  moderationReason: string | null;
  createdAt: string;
}
export interface VerificationCaseDto {
  id: string;
  type: c.VerificationType;
  status: c.VerificationStatus;
  subject: string;
  subjectId: string | null;
  submittedAt: string;
  decidedAt: string | null;
  reasonCode: c.DecisionReason | null;
  decisionNote: string | null;
}
export interface ManagedAthleteDto {
  publicId: string;
  displayName: string;
  bio: string | null;
  dateOfBirth: string;
  isMinor: boolean;
  ageBand: c.AgeBand;
  countryId: string;
  regionId: string | null;
  city: string | null;
  photoUrl: string | null;
  status: c.AthleteStatus;
  statusReason: string | null;
  visibility: c.Visibility;
  effectiveVisibility: c.Visibility;
  hiddenFields: c.HideableField[];
  sports: SportProfileDto[];
  career: (CareerDto & { countryId: string })[];
  statistics: (StatisticsDto & {
    seasonId: string;
    competitionId: string;
    teamType: c.TeamType;
    countryId: string;
  })[];
  achievements: AchievementDto[];
  media: ManagedMediaDto[];
  verifications: VerificationCaseDto[];
  identityStatus: c.VerificationStatus;
  completion: { percent: number; items: CompletionItem[] };
  publishBlockers: string[];
  guardian: GuardianLinkDto | null;
  managedByGuardian: boolean;
  updatedAt: string;
}
export interface AthleteActivityDto {
  days: number;
  views: { date: string; public: number; scouts: number }[];
  totalViews: number;
  scoutViews: number;
  shortlistedCount: number;
  openRequests: number;
}

export interface OrganisationDto {
  id: string;
  name: string;
  type: c.OrganisationType;
  countryId: string;
  website: string | null;
  verification: c.VerificationStatus;
}
export interface ScoutDto {
  publicId: string;
  fullName: string;
  jobTitle: string;
  bio: string | null;
  countryId: string;
  sports: c.SportId[];
  organisation: OrganisationDto;
  identityStatus: c.VerificationStatus;
  verifiedUntil: string | null;
  access: boolean;
  cases: VerificationCaseDto[];
}
export interface ScoutOverviewDto {
  shortlists: number;
  shortlistedAthletes: number;
  requests: Partial<Record<c.ConnectionStatus, number>>;
  notes: number;
}
export interface ShortlistSummaryDto extends NamedRef {
  count: number;
  updatedAt: string;
}
export interface ShortlistDto extends NamedRef {
  items: { athlete: AthleteCardDto; note: string | null; addedAt: string }[];
  /** Athletes who were saved but are no longer visible to this scout. */
  unavailable: number;
}
export interface SavedComparisonDto extends NamedRef {
  sport: c.SportId;
  athleteIds: string[];
  createdAt: string;
}
export interface EvaluationNoteDto {
  id: string;
  athlete: { publicId: string; displayName: string } | null;
  body: string;
  sharedWithOrganisation: boolean;
  authorName: string;
  mine: boolean;
  updatedAt: string;
}

export interface ConnectionDto {
  id: string;
  direction: 'SENT' | 'RECEIVED' | 'GUARDIAN';
  athlete: { publicId: string; displayName: string };
  scout: {
    publicId: string;
    fullName: string;
    jobTitle: string;
    organisation: string;
    identityVerified: boolean;
    organisationVerified: boolean;
  };
  purpose: c.ConnectionPurpose;
  message: string;
  status: c.ConnectionStatus;
  guardianDecision: c.GuardianDecision;
  responseMessage: string | null;
  sharedContact: { label: string; email: string } | null;
  scoutContactEmail: string | null;
  actions: ('ACCEPT' | 'DECLINE' | 'WITHDRAW' | 'GUARDIAN_APPROVE' | 'GUARDIAN_DECLINE' | 'REPORT')[];
  createdAt: string;
  expiresAt: string;
  respondedAt: string | null;
}
export interface NotificationDto {
  id: string;
  title: string;
  body: string;
  href: string | null;
  read: boolean;
  createdAt: string;
}

export interface GuardianAthleteDto {
  publicId: string;
  displayName: string;
  status: c.AthleteStatus;
  photoUrl: string | null;
  link: GuardianLinkDto;
  pendingRequests: number;
}
export interface GuardianInviteDto {
  athleteName: string;
  relationship: c.GuardianRelationshipType;
  emailMatches: boolean;
  status: c.ConsentStatus;
}

export interface AdminOverviewDto {
  users: number;
  publishedProfiles: number;
  openVerifications: number;
  openReports: number;
  safeguardingReports: number;
  pendingMedia: number;
  activeConnections: number;
  oldestOpenVerification: string | null;
}
export interface AdminUserDto {
  id: string;
  name: string;
  email: string;
  roles: c.Role[];
  permissions: c.AdminPermission[];
  status: c.UserStatus;
  statusReason: string | null;
  emailVerified: boolean;
  athletePublicId: string | null;
  scoutPublicId: string | null;
  createdAt: string;
}
export interface AdminAthleteDto {
  publicId: string;
  displayName: string;
  sports: c.SportId[];
  status: c.AthleteStatus;
  visibility: c.Visibility;
  isMinor: boolean;
  consent: c.ConsentStatus | null;
  featured: boolean;
  completeness: number;
  updatedAt: string;
}
export interface AdminVerificationDto extends VerificationCaseDto {
  submittedBy: string;
  reviewer: string | null;
}
export interface AdminVerificationDetailDto extends AdminVerificationDto {
  note: string | null;
  evidenceUrl: string | null;
  evidence: { id: string; name: string; mime: string; url: string }[];
  internalNote: string | null;
  facts: { label: string; value: string }[];
  athletePublicId: string | null;
  events: {
    at: string;
    actor: string;
    to: c.VerificationStatus;
    reasonCode: c.DecisionReason | null;
    note: string | null;
  }[];
  decisions: c.VerificationDecision[];
}
export interface AdminMediaDto extends ManagedMediaDto {
  athlete: { publicId: string; displayName: string; isMinor: boolean } | null;
}
export interface AdminReportDto {
  id: string;
  subjectType: c.ReportSubject;
  subjectLabel: string;
  subjectHref: string | null;
  subjectUserId: string | null;
  category: c.ReportCategory;
  description: string;
  status: c.ReportStatus;
  reporter: string;
  assignee: string | null;
  resolutionNote: string | null;
  createdAt: string;
  resolvedAt: string | null;
}
export interface AuditLogDto {
  id: string;
  at: string;
  actor: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown>;
}
export interface TestMessageDto {
  id: string;
  to: string;
  subject: string;
  body: string;
  createdAt: string;
}
export interface AdminAnalyticsDto {
  days: number;
  registrations: { date: string; athletes: number; scouts: number; guardians: number }[];
  completedProfiles: number;
  athletes: number;
  withVideo: number;
  withCareer: number;
  scouts: number;
  verifiedScouts: number;
  searches: number;
  profileViewsFromSearch: number;
  scoutProfileViews: number;
  shortlistAdds: number;
  connections: Record<c.ConnectionStatus, number>;
  medianVerificationHours: number | null;
  medianReportHours: number | null;
  completenessBySport: { label: string; average: number; count: number }[];
  completenessByAgeBand: { label: string; average: number; count: number }[];
  completenessByRegion: { label: string; average: number; count: number }[];
}
