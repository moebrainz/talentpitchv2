-- Trigram search backs the name and team filters.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ATHLETE', 'SCOUT', 'GUARDIAN', 'ORG_REP', 'ADMIN');

-- CreateEnum
CREATE TYPE "AdminPermission" AS ENUM ('SUPPORT', 'VERIFICATION', 'MODERATION', 'SUPER');

-- CreateEnum
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'RESTRICTED', 'SUSPENDED', 'DELETED');

-- CreateEnum
CREATE TYPE "AthleteStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'CHANGES_REQUIRED', 'PUBLISHED', 'DEACTIVATED', 'RESTRICTED');

-- CreateEnum
CREATE TYPE "Visibility" AS ENUM ('PUBLIC', 'VERIFIED_SCOUTS', 'PRIVATE');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('NOT_SUBMITTED', 'PENDING', 'IN_REVIEW', 'MORE_INFO_REQUIRED', 'VERIFIED', 'REJECTED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "VerificationType" AS ENUM ('PROFILE_PUBLICATION', 'ATHLETE_IDENTITY', 'TEAM_HISTORY', 'STATISTICS', 'ACHIEVEMENT', 'SCOUT_IDENTITY', 'ORGANISATION');

-- CreateEnum
CREATE TYPE "Foot" AS ENUM ('LEFT', 'RIGHT', 'BOTH');

-- CreateEnum
CREATE TYPE "Hand" AS ENUM ('LEFT', 'RIGHT');

-- CreateEnum
CREATE TYPE "TeamType" AS ENUM ('CLUB', 'ACADEMY', 'COMMUNITY', 'SCHOOL', 'REPRESENTATIVE');

-- CreateEnum
CREATE TYPE "CompetitionLevel" AS ENUM ('GRASSROOTS', 'SCHOOL', 'ACADEMY', 'STATE', 'NATIONAL', 'PROFESSIONAL', 'INTERNATIONAL');

-- CreateEnum
CREATE TYPE "MetricValueType" AS ENUM ('INTEGER', 'DECIMAL', 'PERCENT');

-- CreateEnum
CREATE TYPE "StatSource" AS ENUM ('SELF_REPORTED', 'MATCH_REPORT', 'TEAM_RECORD', 'COMPETITION_RECORD', 'MEDIA_REPORT');

-- CreateEnum
CREATE TYPE "MediaType" AS ENUM ('PHOTO', 'VIDEO', 'DOCUMENT');

-- CreateEnum
CREATE TYPE "MediaPurpose" AS ENUM ('PROFILE_PHOTO', 'GALLERY', 'HIGHLIGHT', 'EVIDENCE');

-- CreateEnum
CREATE TYPE "ModerationState" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "VideoProvider" AS ENUM ('YOUTUBE', 'VIMEO');

-- CreateEnum
CREATE TYPE "OrganisationType" AS ENUM ('CLUB', 'ACADEMY', 'FEDERATION', 'AGENCY', 'SCHOOL', 'INDEPENDENT', 'OTHER');

-- CreateEnum
CREATE TYPE "ConnectionPurpose" AS ENUM ('ASSESSMENT', 'TRIAL', 'ACADEMY_PLACE', 'INFORMATION', 'OTHER');

-- CreateEnum
CREATE TYPE "ConnectionStatus" AS ENUM ('PENDING', 'ACCEPTED', 'DECLINED', 'WITHDRAWN', 'EXPIRED', 'REPORTED');

-- CreateEnum
CREATE TYPE "GuardianDecision" AS ENUM ('NOT_REQUIRED', 'PENDING', 'APPROVED', 'DECLINED');

-- CreateEnum
CREATE TYPE "ConsentStatus" AS ENUM ('PENDING', 'GRANTED', 'DECLINED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "GuardianRelationshipType" AS ENUM ('PARENT', 'LEGAL_GUARDIAN', 'OTHER_CARER');

-- CreateEnum
CREATE TYPE "ReportSubject" AS ENUM ('ATHLETE', 'SCOUT', 'MEDIA', 'CONNECTION', 'ACCOUNT');

-- CreateEnum
CREATE TYPE "ReportCategory" AS ENUM ('SAFEGUARDING', 'IMPERSONATION', 'SCAM', 'HARASSMENT', 'INACCURATE', 'INAPPROPRIATE_CONTENT', 'CORRECTION_REQUEST', 'APPEAL', 'OTHER');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "signupRole" TEXT,
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "statusReason" TEXT,
    "deletionRequestedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "userId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" UUID NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMPTZ,
    "refreshTokenExpiresAt" TIMESTAMPTZ,
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_verifications" (
    "id" UUID NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "auth_verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_roles" (
    "userId" UUID NOT NULL,
    "role" "Role" NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("userId","role")
);

-- CreateTable
CREATE TABLE "admin_grants" (
    "userId" UUID NOT NULL,
    "permission" "AdminPermission" NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_grants_pkey" PRIMARY KEY ("userId","permission")
);

-- CreateTable
CREATE TABLE "countries" (
    "id" UUID NOT NULL,
    "code" CHAR(2) NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "countries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "regions" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "countryId" UUID NOT NULL,

    CONSTRAINT "regions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sports" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "sports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "positions" (
    "id" UUID NOT NULL,
    "sportId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "group" TEXT NOT NULL,
    "mapX" INTEGER,
    "mapY" INTEGER,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "positions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "metric_definitions" (
    "id" UUID NOT NULL,
    "sportId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "shortLabel" TEXT NOT NULL,
    "valueType" "MetricValueType" NOT NULL DEFAULT 'INTEGER',
    "maxValue" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "metric_definitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "competitions" (
    "id" UUID NOT NULL,
    "sportId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "organiser" TEXT,
    "countryId" UUID,
    "level" "CompetitionLevel" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "competitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seasons" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "seasons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "teams" (
    "id" UUID NOT NULL,
    "sportId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "type" "TeamType" NOT NULL,
    "countryId" UUID NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "teams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "athletes" (
    "id" UUID NOT NULL,
    "publicId" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "displayName" TEXT NOT NULL,
    "bio" TEXT,
    "countryId" UUID NOT NULL,
    "regionId" UUID,
    "city" TEXT,
    "status" "AthleteStatus" NOT NULL DEFAULT 'DRAFT',
    "statusReason" TEXT,
    "visibility" "Visibility" NOT NULL DEFAULT 'VERIFIED_SCOUTS',
    "hiddenFields" TEXT[] DEFAULT ARRAY['city']::TEXT[],
    "completeness" INTEGER NOT NULL DEFAULT 0,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "isSample" BOOLEAN NOT NULL DEFAULT false,
    "approvedAt" TIMESTAMPTZ,
    "publishedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "athletes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "athlete_private" (
    "athleteId" UUID NOT NULL,
    "dateOfBirth" DATE NOT NULL,

    CONSTRAINT "athlete_private_pkey" PRIMARY KEY ("athleteId")
);

-- CreateTable
CREATE TABLE "athlete_sports" (
    "athleteId" UUID NOT NULL,
    "sportId" TEXT NOT NULL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "athlete_sports_pkey" PRIMARY KEY ("athleteId","sportId")
);

-- CreateTable
CREATE TABLE "athlete_positions" (
    "athleteId" UUID NOT NULL,
    "positionId" UUID NOT NULL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "athlete_positions_pkey" PRIMARY KEY ("athleteId","positionId")
);

-- CreateTable
CREATE TABLE "football_profiles" (
    "athleteId" UUID NOT NULL,
    "preferredFoot" "Foot" NOT NULL,
    "heightCm" INTEGER,

    CONSTRAINT "football_profiles_pkey" PRIMARY KEY ("athleteId")
);

-- CreateTable
CREATE TABLE "basketball_profiles" (
    "athleteId" UUID NOT NULL,
    "heightCm" INTEGER,
    "wingspanCm" INTEGER,
    "shootingHand" "Hand",

    CONSTRAINT "basketball_profiles_pkey" PRIMARY KEY ("athleteId")
);

-- CreateTable
CREATE TABLE "athlete_team_history" (
    "id" UUID NOT NULL,
    "athleteId" UUID NOT NULL,
    "sportId" TEXT NOT NULL,
    "teamId" UUID NOT NULL,
    "role" TEXT,
    "startDate" DATE NOT NULL,
    "endDate" DATE,
    "verification" "VerificationStatus" NOT NULL DEFAULT 'NOT_SUBMITTED',
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "athlete_team_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "athlete_season_statistics" (
    "id" UUID NOT NULL,
    "athleteId" UUID NOT NULL,
    "sportId" TEXT NOT NULL,
    "seasonId" UUID NOT NULL,
    "competitionId" UUID NOT NULL,
    "teamId" UUID NOT NULL,
    "sourceType" "StatSource" NOT NULL DEFAULT 'SELF_REPORTED',
    "sourceReference" TEXT,
    "context" TEXT,
    "verification" "VerificationStatus" NOT NULL DEFAULT 'NOT_SUBMITTED',
    "reviewerId" UUID,
    "reviewedAt" TIMESTAMPTZ,
    "submittedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "athlete_season_statistics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "statistic_values" (
    "statisticsId" UUID NOT NULL,
    "metricId" UUID NOT NULL,
    "value" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "statistic_values_pkey" PRIMARY KEY ("statisticsId","metricId")
);

-- CreateTable
CREATE TABLE "achievements" (
    "id" UUID NOT NULL,
    "athleteId" UUID NOT NULL,
    "sportId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "issuer" TEXT,
    "year" INTEGER NOT NULL,
    "description" TEXT,
    "verification" "VerificationStatus" NOT NULL DEFAULT 'NOT_SUBMITTED',
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "achievements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_assets" (
    "id" UUID NOT NULL,
    "ownerId" UUID NOT NULL,
    "athleteId" UUID,
    "sportId" TEXT,
    "type" "MediaType" NOT NULL,
    "purpose" "MediaPurpose" NOT NULL,
    "storageKey" TEXT,
    "thumbKey" TEXT,
    "mimeType" TEXT,
    "sizeBytes" INTEGER,
    "fileName" TEXT,
    "provider" "VideoProvider",
    "providerVideoId" TEXT,
    "title" TEXT,
    "description" TEXT,
    "eventDate" DATE,
    "competitionName" TEXT,
    "moderation" "ModerationState" NOT NULL DEFAULT 'PENDING',
    "moderationReason" TEXT,
    "moderatedById" UUID,
    "moderatedAt" TIMESTAMPTZ,
    "rightsConfirmed" TIMESTAMPTZ,
    "rightsVersion" TEXT,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "guardian_relationships" (
    "id" UUID NOT NULL,
    "athleteId" UUID NOT NULL,
    "guardianId" UUID,
    "invitedName" TEXT NOT NULL,
    "invitedEmail" TEXT NOT NULL,
    "relationship" "GuardianRelationshipType" NOT NULL,
    "status" "ConsentStatus" NOT NULL DEFAULT 'PENDING',
    "tokenHash" TEXT,
    "tokenExpiresAt" TIMESTAMPTZ,
    "consentVersion" TEXT,
    "allowPublicProfile" BOOLEAN NOT NULL DEFAULT false,
    "allowConnectionRequests" BOOLEAN NOT NULL DEFAULT false,
    "decidedAt" TIMESTAMPTZ,
    "withdrawnAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "guardian_relationships_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification_cases" (
    "id" UUID NOT NULL,
    "type" "VerificationType" NOT NULL,
    "status" "VerificationStatus" NOT NULL DEFAULT 'PENDING',
    "submitterId" UUID NOT NULL,
    "athleteId" UUID,
    "scoutProfileId" UUID,
    "organisationId" UUID,
    "teamHistoryId" UUID,
    "statisticsId" UUID,
    "achievementId" UUID,
    "note" TEXT,
    "evidenceUrl" TEXT,
    "reviewerId" UUID,
    "reasonCode" TEXT,
    "decisionNote" TEXT,
    "internalNote" TEXT,
    "previousCaseId" UUID,
    "submittedAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMPTZ,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "verification_cases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "verification_evidence" (
    "caseId" UUID NOT NULL,
    "mediaId" UUID NOT NULL,

    CONSTRAINT "verification_evidence_pkey" PRIMARY KEY ("caseId","mediaId")
);

-- CreateTable
CREATE TABLE "verification_events" (
    "id" UUID NOT NULL,
    "caseId" UUID NOT NULL,
    "actorId" UUID,
    "toStatus" "VerificationStatus" NOT NULL,
    "reasonCode" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "verification_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organisations" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "type" "OrganisationType" NOT NULL,
    "countryId" UUID NOT NULL,
    "website" TEXT,
    "verification" "VerificationStatus" NOT NULL DEFAULT 'NOT_SUBMITTED',
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "organisations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scout_profiles" (
    "id" UUID NOT NULL,
    "publicId" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "fullName" TEXT NOT NULL,
    "jobTitle" TEXT NOT NULL,
    "bio" TEXT,
    "countryId" UUID NOT NULL,
    "sports" TEXT[],
    "organisationId" UUID NOT NULL,
    "verification" "VerificationStatus" NOT NULL DEFAULT 'NOT_SUBMITTED',
    "verifiedUntil" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "scout_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shortlists" (
    "id" UUID NOT NULL,
    "ownerId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "shortlists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shortlist_athletes" (
    "shortlistId" UUID NOT NULL,
    "athleteId" UUID NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shortlist_athletes_pkey" PRIMARY KEY ("shortlistId","athleteId")
);

-- CreateTable
CREATE TABLE "comparisons" (
    "id" UUID NOT NULL,
    "ownerId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "sportId" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "comparisons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "comparison_athletes" (
    "comparisonId" UUID NOT NULL,
    "athleteId" UUID NOT NULL,

    CONSTRAINT "comparison_athletes_pkey" PRIMARY KEY ("comparisonId","athleteId")
);

-- CreateTable
CREATE TABLE "evaluation_notes" (
    "id" UUID NOT NULL,
    "authorId" UUID NOT NULL,
    "athleteId" UUID NOT NULL,
    "organisationId" UUID,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "evaluation_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "connection_requests" (
    "id" UUID NOT NULL,
    "scoutId" UUID NOT NULL,
    "athleteId" UUID NOT NULL,
    "organisationName" TEXT NOT NULL,
    "purpose" "ConnectionPurpose" NOT NULL,
    "message" TEXT NOT NULL,
    "status" "ConnectionStatus" NOT NULL DEFAULT 'PENDING',
    "guardianDecision" "GuardianDecision" NOT NULL DEFAULT 'NOT_REQUIRED',
    "guardianId" UUID,
    "guardianAt" TIMESTAMPTZ,
    "responseMessage" TEXT,
    "contactLabel" TEXT,
    "contactEmail" TEXT,
    "scoutEmail" TEXT,
    "respondedAt" TIMESTAMPTZ,
    "expiresAt" TIMESTAMPTZ NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "connection_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blocks" (
    "athleteId" UUID NOT NULL,
    "scoutId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blocks_pkey" PRIMARY KEY ("athleteId","scoutId")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "href" TEXT,
    "readAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reports" (
    "id" UUID NOT NULL,
    "reporterId" UUID,
    "reporterEmail" TEXT,
    "subjectType" "ReportSubject" NOT NULL,
    "subjectUserId" UUID,
    "athleteId" UUID,
    "mediaId" UUID,
    "connectionId" UUID,
    "category" "ReportCategory" NOT NULL,
    "description" TEXT NOT NULL,
    "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
    "assigneeId" UUID,
    "resolutionNote" TEXT,
    "resolvedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
    "actorId" UUID,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "metadata" JSONB NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile_views" (
    "id" UUID NOT NULL,
    "athleteId" UUID NOT NULL,
    "viewerKey" TEXT NOT NULL,
    "byScout" BOOLEAN NOT NULL,
    "fromSearch" BOOLEAN NOT NULL DEFAULT false,
    "day" DATE NOT NULL,

    CONSTRAINT "profile_views_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_counters" (
    "day" DATE NOT NULL,
    "name" TEXT NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "daily_counters_pkey" PRIMARY KEY ("day","name")
);

-- CreateTable
CREATE TABLE "email_outbox" (
    "id" UUID NOT NULL,
    "to" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "body" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMPTZ,
    "failedAt" TIMESTAMPTZ,
    "lastError" TEXT,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_outbox_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "site_settings" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "site_settings_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_status_idx" ON "users"("status");

-- CreateIndex
CREATE INDEX "users_createdAt_idx" ON "users"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_key" ON "sessions"("token");

-- CreateIndex
CREATE INDEX "sessions_userId_idx" ON "sessions"("userId");

-- CreateIndex
CREATE INDEX "accounts_userId_idx" ON "accounts"("userId");

-- CreateIndex
CREATE INDEX "auth_verifications_identifier_idx" ON "auth_verifications"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "countries_code_key" ON "countries"("code");

-- CreateIndex
CREATE UNIQUE INDEX "regions_countryId_name_key" ON "regions"("countryId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "positions_sportId_code_key" ON "positions"("sportId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "metric_definitions_sportId_key_key" ON "metric_definitions"("sportId", "key");

-- CreateIndex
CREATE INDEX "competitions_level_idx" ON "competitions"("level");

-- CreateIndex
CREATE UNIQUE INDEX "competitions_sportId_name_key" ON "competitions"("sportId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "seasons_name_key" ON "seasons"("name");

-- CreateIndex
CREATE INDEX "teams_name_trgm" ON "teams" USING GIN ("normalizedName" gin_trgm_ops);

-- CreateIndex
CREATE UNIQUE INDEX "teams_sportId_countryId_type_normalizedName_key" ON "teams"("sportId", "countryId", "type", "normalizedName");

-- CreateIndex
CREATE UNIQUE INDEX "athletes_publicId_key" ON "athletes"("publicId");

-- CreateIndex
CREATE UNIQUE INDEX "athletes_userId_key" ON "athletes"("userId");

-- CreateIndex
CREATE INDEX "athletes_status_visibility_updatedAt_id_idx" ON "athletes"("status", "visibility", "updatedAt" DESC, "id");

-- CreateIndex
CREATE INDEX "athletes_countryId_regionId_idx" ON "athletes"("countryId", "regionId");

-- CreateIndex
CREATE INDEX "athletes_name_trgm" ON "athletes" USING GIN ("displayName" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "athlete_private_dateOfBirth_idx" ON "athlete_private"("dateOfBirth");

-- CreateIndex
CREATE INDEX "athlete_sports_sportId_idx" ON "athlete_sports"("sportId");

-- CreateIndex
CREATE INDEX "athlete_positions_positionId_idx" ON "athlete_positions"("positionId");

-- CreateIndex
CREATE INDEX "football_profiles_preferredFoot_idx" ON "football_profiles"("preferredFoot");

-- CreateIndex
CREATE INDEX "basketball_profiles_heightCm_idx" ON "basketball_profiles"("heightCm");

-- CreateIndex
CREATE INDEX "athlete_team_history_athleteId_idx" ON "athlete_team_history"("athleteId");

-- CreateIndex
CREATE INDEX "athlete_team_history_teamId_idx" ON "athlete_team_history"("teamId");

-- CreateIndex
CREATE INDEX "athlete_season_statistics_competitionId_idx" ON "athlete_season_statistics"("competitionId");

-- CreateIndex
CREATE UNIQUE INDEX "athlete_season_statistics_athleteId_seasonId_competitionId__key" ON "athlete_season_statistics"("athleteId", "seasonId", "competitionId", "teamId");

-- CreateIndex
CREATE INDEX "statistic_values_metricId_value_idx" ON "statistic_values"("metricId", "value");

-- CreateIndex
CREATE INDEX "achievements_athleteId_idx" ON "achievements"("athleteId");

-- CreateIndex
CREATE UNIQUE INDEX "media_assets_storageKey_key" ON "media_assets"("storageKey");

-- CreateIndex
CREATE INDEX "media_assets_athleteId_type_moderation_idx" ON "media_assets"("athleteId", "type", "moderation");

-- CreateIndex
CREATE INDEX "media_assets_moderation_createdAt_idx" ON "media_assets"("moderation", "createdAt");

-- CreateIndex
CREATE INDEX "media_assets_ownerId_idx" ON "media_assets"("ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "guardian_relationships_tokenHash_key" ON "guardian_relationships"("tokenHash");

-- CreateIndex
CREATE INDEX "guardian_relationships_athleteId_status_idx" ON "guardian_relationships"("athleteId", "status");

-- CreateIndex
CREATE INDEX "guardian_relationships_guardianId_status_idx" ON "guardian_relationships"("guardianId", "status");

-- CreateIndex
CREATE INDEX "verification_cases_status_submittedAt_idx" ON "verification_cases"("status", "submittedAt");

-- CreateIndex
CREATE INDEX "verification_cases_athleteId_type_idx" ON "verification_cases"("athleteId", "type");

-- CreateIndex
CREATE INDEX "verification_cases_submitterId_idx" ON "verification_cases"("submitterId");

-- CreateIndex
CREATE INDEX "verification_events_caseId_createdAt_idx" ON "verification_events"("caseId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "organisations_countryId_normalizedName_key" ON "organisations"("countryId", "normalizedName");

-- CreateIndex
CREATE UNIQUE INDEX "scout_profiles_publicId_key" ON "scout_profiles"("publicId");

-- CreateIndex
CREATE UNIQUE INDEX "scout_profiles_userId_key" ON "scout_profiles"("userId");

-- CreateIndex
CREATE INDEX "scout_profiles_organisationId_idx" ON "scout_profiles"("organisationId");

-- CreateIndex
CREATE UNIQUE INDEX "shortlists_ownerId_name_key" ON "shortlists"("ownerId", "name");

-- CreateIndex
CREATE INDEX "shortlist_athletes_athleteId_idx" ON "shortlist_athletes"("athleteId");

-- CreateIndex
CREATE INDEX "comparisons_ownerId_idx" ON "comparisons"("ownerId");

-- CreateIndex
CREATE INDEX "evaluation_notes_athleteId_idx" ON "evaluation_notes"("athleteId");

-- CreateIndex
CREATE INDEX "evaluation_notes_authorId_idx" ON "evaluation_notes"("authorId");

-- CreateIndex
CREATE INDEX "evaluation_notes_organisationId_idx" ON "evaluation_notes"("organisationId");

-- CreateIndex
CREATE INDEX "connection_requests_scoutId_createdAt_idx" ON "connection_requests"("scoutId", "createdAt");

-- CreateIndex
CREATE INDEX "connection_requests_athleteId_createdAt_idx" ON "connection_requests"("athleteId", "createdAt");

-- CreateIndex
CREATE INDEX "connection_requests_status_expiresAt_idx" ON "connection_requests"("status", "expiresAt");

-- CreateIndex
CREATE INDEX "notifications_userId_readAt_createdAt_idx" ON "notifications"("userId", "readAt", "createdAt");

-- CreateIndex
CREATE INDEX "reports_status_category_createdAt_idx" ON "reports"("status", "category", "createdAt");

-- CreateIndex
CREATE INDEX "audit_logs_createdAt_idx" ON "audit_logs"("createdAt");

-- CreateIndex
CREATE INDEX "audit_logs_entityId_idx" ON "audit_logs"("entityId");

-- CreateIndex
CREATE INDEX "audit_logs_actorId_idx" ON "audit_logs"("actorId");

-- CreateIndex
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");

-- CreateIndex
CREATE INDEX "profile_views_day_idx" ON "profile_views"("day");

-- CreateIndex
CREATE UNIQUE INDEX "profile_views_athleteId_viewerKey_day_key" ON "profile_views"("athleteId", "viewerKey", "day");

-- CreateIndex
CREATE INDEX "email_outbox_sentAt_failedAt_nextAttemptAt_idx" ON "email_outbox"("sentAt", "failedAt", "nextAttemptAt");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_grants" ADD CONSTRAINT "admin_grants_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "regions" ADD CONSTRAINT "regions_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "positions" ADD CONSTRAINT "positions_sportId_fkey" FOREIGN KEY ("sportId") REFERENCES "sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "metric_definitions" ADD CONSTRAINT "metric_definitions_sportId_fkey" FOREIGN KEY ("sportId") REFERENCES "sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competitions" ADD CONSTRAINT "competitions_sportId_fkey" FOREIGN KEY ("sportId") REFERENCES "sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competitions" ADD CONSTRAINT "competitions_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "countries"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teams" ADD CONSTRAINT "teams_sportId_fkey" FOREIGN KEY ("sportId") REFERENCES "sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "teams" ADD CONSTRAINT "teams_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athletes" ADD CONSTRAINT "athletes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athletes" ADD CONSTRAINT "athletes_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athletes" ADD CONSTRAINT "athletes_regionId_fkey" FOREIGN KEY ("regionId") REFERENCES "regions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_private" ADD CONSTRAINT "athlete_private_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "athletes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_sports" ADD CONSTRAINT "athlete_sports_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "athletes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_sports" ADD CONSTRAINT "athlete_sports_sportId_fkey" FOREIGN KEY ("sportId") REFERENCES "sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_positions" ADD CONSTRAINT "athlete_positions_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "athletes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_positions" ADD CONSTRAINT "athlete_positions_positionId_fkey" FOREIGN KEY ("positionId") REFERENCES "positions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "football_profiles" ADD CONSTRAINT "football_profiles_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "athletes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "basketball_profiles" ADD CONSTRAINT "basketball_profiles_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "athletes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_team_history" ADD CONSTRAINT "athlete_team_history_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "athletes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_team_history" ADD CONSTRAINT "athlete_team_history_sportId_fkey" FOREIGN KEY ("sportId") REFERENCES "sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_team_history" ADD CONSTRAINT "athlete_team_history_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_season_statistics" ADD CONSTRAINT "athlete_season_statistics_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "athletes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_season_statistics" ADD CONSTRAINT "athlete_season_statistics_sportId_fkey" FOREIGN KEY ("sportId") REFERENCES "sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_season_statistics" ADD CONSTRAINT "athlete_season_statistics_seasonId_fkey" FOREIGN KEY ("seasonId") REFERENCES "seasons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_season_statistics" ADD CONSTRAINT "athlete_season_statistics_competitionId_fkey" FOREIGN KEY ("competitionId") REFERENCES "competitions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "athlete_season_statistics" ADD CONSTRAINT "athlete_season_statistics_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "teams"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "statistic_values" ADD CONSTRAINT "statistic_values_statisticsId_fkey" FOREIGN KEY ("statisticsId") REFERENCES "athlete_season_statistics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "statistic_values" ADD CONSTRAINT "statistic_values_metricId_fkey" FOREIGN KEY ("metricId") REFERENCES "metric_definitions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "achievements" ADD CONSTRAINT "achievements_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "athletes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "achievements" ADD CONSTRAINT "achievements_sportId_fkey" FOREIGN KEY ("sportId") REFERENCES "sports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "athletes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_sportId_fkey" FOREIGN KEY ("sportId") REFERENCES "sports"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guardian_relationships" ADD CONSTRAINT "guardian_relationships_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "athletes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "guardian_relationships" ADD CONSTRAINT "guardian_relationships_guardianId_fkey" FOREIGN KEY ("guardianId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_cases" ADD CONSTRAINT "verification_cases_submitterId_fkey" FOREIGN KEY ("submitterId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_cases" ADD CONSTRAINT "verification_cases_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_cases" ADD CONSTRAINT "verification_cases_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "athletes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_cases" ADD CONSTRAINT "verification_cases_scoutProfileId_fkey" FOREIGN KEY ("scoutProfileId") REFERENCES "scout_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_cases" ADD CONSTRAINT "verification_cases_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_cases" ADD CONSTRAINT "verification_cases_teamHistoryId_fkey" FOREIGN KEY ("teamHistoryId") REFERENCES "athlete_team_history"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_cases" ADD CONSTRAINT "verification_cases_statisticsId_fkey" FOREIGN KEY ("statisticsId") REFERENCES "athlete_season_statistics"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_cases" ADD CONSTRAINT "verification_cases_achievementId_fkey" FOREIGN KEY ("achievementId") REFERENCES "achievements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_cases" ADD CONSTRAINT "verification_cases_previousCaseId_fkey" FOREIGN KEY ("previousCaseId") REFERENCES "verification_cases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_evidence" ADD CONSTRAINT "verification_evidence_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "verification_cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_evidence" ADD CONSTRAINT "verification_evidence_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "media_assets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_events" ADD CONSTRAINT "verification_events_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "verification_cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organisations" ADD CONSTRAINT "organisations_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scout_profiles" ADD CONSTRAINT "scout_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scout_profiles" ADD CONSTRAINT "scout_profiles_countryId_fkey" FOREIGN KEY ("countryId") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scout_profiles" ADD CONSTRAINT "scout_profiles_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "organisations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shortlists" ADD CONSTRAINT "shortlists_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "scout_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shortlist_athletes" ADD CONSTRAINT "shortlist_athletes_shortlistId_fkey" FOREIGN KEY ("shortlistId") REFERENCES "shortlists"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shortlist_athletes" ADD CONSTRAINT "shortlist_athletes_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "athletes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comparisons" ADD CONSTRAINT "comparisons_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "scout_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comparison_athletes" ADD CONSTRAINT "comparison_athletes_comparisonId_fkey" FOREIGN KEY ("comparisonId") REFERENCES "comparisons"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "comparison_athletes" ADD CONSTRAINT "comparison_athletes_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "athletes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evaluation_notes" ADD CONSTRAINT "evaluation_notes_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "scout_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evaluation_notes" ADD CONSTRAINT "evaluation_notes_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "athletes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connection_requests" ADD CONSTRAINT "connection_requests_scoutId_fkey" FOREIGN KEY ("scoutId") REFERENCES "scout_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connection_requests" ADD CONSTRAINT "connection_requests_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "athletes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blocks" ADD CONSTRAINT "blocks_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "athletes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blocks" ADD CONSTRAINT "blocks_scoutId_fkey" FOREIGN KEY ("scoutId") REFERENCES "scout_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_subjectUserId_fkey" FOREIGN KEY ("subjectUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "athletes"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_mediaId_fkey" FOREIGN KEY ("mediaId") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_connectionId_fkey" FOREIGN KEY ("connectionId") REFERENCES "connection_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_views" ADD CONSTRAINT "profile_views_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "athletes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- One open request at a time between a scout and an athlete.
CREATE UNIQUE INDEX "connection_requests_one_pending" ON "connection_requests" ("scoutId", "athleteId") WHERE "status" = 'PENDING';

-- One live guardian link per athlete.
CREATE UNIQUE INDEX "guardian_relationships_one_live" ON "guardian_relationships" ("athleteId") WHERE "status" IN ('PENDING', 'GRANTED');

-- One primary sport per athlete.
CREATE UNIQUE INDEX "athlete_sports_one_primary" ON "athlete_sports" ("athleteId") WHERE "isPrimary";

-- The audit trail is append-only, including for the application's own database user.
CREATE FUNCTION audit_logs_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit_logs is append-only';
END;
$$;
CREATE TRIGGER audit_logs_no_change BEFORE UPDATE OR DELETE ON "audit_logs"
  FOR EACH ROW EXECUTE FUNCTION audit_logs_append_only();
