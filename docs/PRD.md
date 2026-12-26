# TalentHub --- Product Requirements Document (PRD)

## Unified Football & Basketball Talent Discovery Platform

**Version:** 1.0\
**Date:** 26 December 2026\
**Product priority:** Football first; basketball second\
**Initial market:** Nigeria, with an architecture designed for wider
African expansion\
**Product type:** Responsive web application (mobile-first)

------------------------------------------------------------------------

## 1. Executive summary

TalentHub is a sports talent discovery platform that helps emerging
African athletes create credible digital profiles, showcase their
abilities, and become discoverable by verified scouts, coaches,
academies, clubs, and sporting organisations.

The first release will focus on **football**. **Basketball** will be the
second sport. Both sports live inside one application and share
accounts, authentication, media infrastructure, verification workflows,
discovery tools, messaging/connection requests, administration, and
analytics. Each sport has its own profile fields, positions, statistics,
and evaluation attributes.

TalentHub is not intended to be merely a social network or a public list
of names. Its value is structured, searchable, evidence-supported
athlete information that helps legitimate talent evaluators identify
players and decide whether to make contact or arrange further
assessment.

### Product proposition

-   Athletes: create a professional sports profile, add career history
    and performance evidence, and become discoverable.
-   Scouts and recruiters: search, filter, review, compare, shortlist,
    and request contact with relevant athletes.
-   Academies and clubs: present their athletes and maintain structured
    squad information (a later release).
-   Administrators/verifiers: maintain platform quality, verify claims
    and accounts, moderate content, and protect young users.

### Product principles

1.  **Credibility over vanity metrics:** distinguish self-reported
    information from verified information.
2.  **Safety by design:** protect minors and limit exposure of private
    information.
3.  **Mobile-first:** assume many athletes will register and upload
    content using a phone and variable network connectivity.
4.  **Evidence-led profiles:** connect statistics and achievements to a
    season, competition, match, source, or verification status where
    possible.
5.  **One platform, sport-specific data:** shared infrastructure without
    forcing football and basketball into identical data models.
6.  **Nigeria first, Africa ready:** support country, state, city,
    currency-neutral records, and future localisation.

------------------------------------------------------------------------

## 2. Goals, non-goals, and success measures

### 2.1 Goals

-   Allow footballers to register and build structured, shareable
    athlete profiles.
-   Let verified scouts discover players through useful filters and
    review evidence.
-   Support player highlight videos, photos, statistics, career history,
    and achievements.
-   Provide safe connection-request workflows between athletes/guardians
    and verified talent evaluators.
-   Give administrators tools for account review, profile verification,
    content moderation, and audit history.
-   Establish a reusable foundation for basketball.
-   Provide responsive desktop, tablet, and mobile web experiences.

### 2.2 Initial non-goals

Do not include these in the first MVP unless research validates the
need:

-   Live match streaming or a full video-hosting/transcoding platform.
-   Automated AI talent ratings or claims that an algorithm can predict
    career success.
-   Player transfer marketplace, contract negotiation, payments, or
    agent commissions.
-   Betting, gambling, or sports prediction features.
-   Public real-time GPS/location tracking.
-   Native iOS and Android apps. Build a responsive web app first;
    consider a PWA later.
-   Open, unrestricted direct messaging between adults and minors.
-   Automatic verification of every statistic without a trusted source.

### 2.3 MVP success measures

Track measurable outcomes rather than treating registrations as the only
measure.

-   Number of completed athlete profiles.
-   Percentage of profiles with at least one usable highlight video.
-   Percentage of profiles with a meaningful career history or
    competition record.
-   Number and percentage of scout accounts successfully verified.
-   Search-to-profile-view conversion.
-   Profile-view-to-shortlist conversion.
-   Connection requests sent, accepted, declined, and reported.
-   Median time from verification submission to decision.
-   Profile completion rate by sport, age group, and region.
-   Abuse reports and moderation response time.
-   Application performance, error rate, and successful media uploads.

Do not publish rankings or success claims based on incomplete or
unverified data.

------------------------------------------------------------------------

## 3. Users, roles, and permissions

### 3.1 Athlete / player

Can: - Register and select football or basketball as their sport. -
Create and edit their own profile. - Add playing position, location at
an appropriate level of granularity, career history, statistics,
achievements, and media. - Submit information for verification. -
Control which profile fields are public. - View profile activity and
connection requests. - Report suspicious accounts or inappropriate
behaviour.

Cannot: - Mark their own claims as verified. - See another athlete's
private information. - Contact scouts through unrestricted channels
unless the platform's safety policy permits it.

### 3.2 Parent / guardian

Required for applicable underage-user workflows. Can: - Provide and
manage consent where legally required. - Help manage a minor's
profile. - Receive or approve relevant connection/contact requests. -
Report concerns and request correction or removal of information.

The exact age thresholds, consent wording, retention rules, and legal
basis must be reviewed by qualified Nigerian privacy and
child-safeguarding professionals before launch.

### 3.3 Scout / recruiter

Can, after identity and organisation review: - Create a professional
scout profile. - Search and filter athletes. - View information
permitted by the athlete's visibility settings and the scout's access
level. - Save athletes to private shortlists. - Compare athlete
profiles. - Submit structured connection requests with a reason and
organisation context. - Record private evaluation notes for their own
organisation, subject to policy. - Report inaccurate or suspicious
profiles.

Cannot: - Claim to represent a club or organisation without review. -
Access private contact details by default. - bypass guardian or
minor-safety workflows. - Publicly expose private scouting notes.

### 3.4 Academy / club representative (post-MVP or controlled pilot)

Can: - Create an organisation profile. - Submit organisation
verification documents. - Manage an academy or club roster. - Invite
athletes or guardians to associate a profile with the organisation. -
Submit competition and team-history information.

An organisation must not be able to take ownership of an athlete's
personal profile.

### 3.5 Administrator

Can: - Manage users, roles, sport categories, positions, countries,
states, competitions, and reference data. - Review scout and
organisation verification. - Review athlete verification submissions. -
Moderate media and reported content. - Suspend, restrict, or reinstate
accounts according to policy. - Review audit logs and platform
activity. - Manage featured profiles and homepage content. - View
operational analytics.

Use least-privilege permissions. Separate support, verification,
moderation, and super-administrator permissions where practical.

------------------------------------------------------------------------

## 4. Product structure and navigation

### 4.1 Main public navigation

-   Home
-   Football
-   Basketball
-   Discover Talent
-   How It Works
-   About
-   Sign In
-   Create Profile

Football should be the default sport landing experience and receive the
strongest visual emphasis. Basketball should be clearly available as the
second division, not hidden or treated as a different product.

### 4.2 Authenticated navigation

**Athlete** - Overview - My Profile - Career & Teams - Statistics -
Videos & Photos - Verification - Opportunities / Requests -
Notifications - Account & Privacy

**Scout** - Overview - Discover Players - Shortlists - Comparisons -
Connection Requests - Evaluation Notes - Organisation Profile -
Notifications - Account & Verification

**Administrator** - Overview - Users - Athlete Profiles - Scout
Verification - Organisations - Verification Queue - Media & Reports -
Reference Data - Audit Logs - Analytics - Settings

------------------------------------------------------------------------

## 5. Five core design concepts and their execution requirements

The five visual directions are a starting point for the design system.
They should be refined into a complete, consistent product rather than
implemented as unrelated mockups.

### Design 1 --- Public landing page / modern hero

**Purpose:** Explain TalentHub quickly and move visitors into athlete
registration or talent discovery.

**Required sections:** 1. Responsive navigation with TalentHub identity
and Football/Basketball selector. 2. Hero headline: a clear message
about discovering and showcasing African sports talent. 3. Primary CTA:
Create Your Profile. 4. Secondary CTA: Explore Players. 5. Sport
selector or sport feature cards, with Football featured first. 6.
Trust/value strip: verified profiles, evidence-led information, scout
discovery. 7. Featured football talents, only using consented demo or
approved profiles. 8. How it works: Create Profile → Showcase Ability →
Get Discovered → Connect Safely. 9. How scouts use the platform. 10.
Basketball introduction and entry point. 11. Safety, verification, and
privacy explanation. 12. FAQ and footer with contact, terms, privacy,
safeguarding, and social links.

**Interactions:** - Sport selector navigates to the correct sport
experience. - CTA routes to the correct registration or discovery
flow. - Featured athlete cards open public profile pages. - Search entry
routes to discovery with the query preserved.

**Design guidance:** - Premium sports-tech aesthetic; energetic but
credible. - Deep green, charcoal, white, and controlled orange
accents. - Use strong sports photography with appropriate usage
rights. - Avoid clutter, fake metrics, fabricated testimonials, and
unsupported claims. - Ensure readable contrast, keyboard focus, and
mobile navigation.

### Design 2 --- Athlete dashboard

**Purpose:** Give a player a clear view of profile quality, activity,
and next steps.

**Required sections:** - Welcome panel and profile completion
progress. - Profile visibility status and verification status. - Quick
actions: edit profile, add video, add statistics, submit verification. -
Profile views and discovery activity, with clear date ranges and
definitions. - Recent connection requests and notifications. - Career
history summary. - Latest media. - Missing-information checklist. -
Privacy and guardian/consent status where applicable.

**Interactions:** - Dashboard cards navigate to the relevant edit or
detail screen. - Profile completion updates from saved data, not
hardcoded percentages. - A player can preview their public profile. -
Verification status explains what is pending, approved, rejected, or
requires changes. - Activity analytics must not expose the identity of
viewers unless the viewer has explicitly chosen to share it and policy
permits it.

**Important:** A profile view is not proof of scout interest or a
promise of recruitment.

### Design 3 --- Talent discovery / search

**Purpose:** Enable legitimate scouts to find relevant athletes
efficiently.

**Required features:** - Search by name or public athlete identifier. -
Sport selector; Football is the default. - Football filters: country,
state/region, age band, position, preferred foot, current team/academy,
competition level, profile verification, video availability, and
relevant statistics. - Basketball filters: country, state/region, age
band, position, height where voluntarily provided, team/academy,
competition level, verification, video availability, and relevant
statistics. - Sort by recently updated, profile completeness, or other
transparent criteria. - Player cards with name, age band or approved age
display, position, region, team (if public), verification label, and
media indicator. - Save to shortlist. - Pagination or accessible
infinite loading. - Empty, loading, error, and no-results states.

**Access rules:** - Public visitors see only public, approved profile
fields. - Verified scouts may receive additional access according to
player/guardian permissions. - Never expose private contact details in
search results. - Avoid default rankings that imply objective talent
quality. - Filters must not discriminate unlawfully or use sensitive
personal characteristics.

### Design 4 --- Individual athlete profile

**Purpose:** Present a structured and credible athlete portfolio.

**Shared profile sections:** - Profile photo and display name. - Sport
and playing position. - Country and region at a safe level of detail. -
Short biography. - Current team or academy, if public and confirmed. -
Career history. - Competition and season history. - Statistics with
season, competition, appearances, and source. - Highlight videos and
approved photos. - Achievements and awards. - Verification labels and
last-updated date. - Contact/request pathway appropriate to age and
permissions.

**Football-specific fields:** - Primary and secondary position. -
Preferred foot. - Height, if voluntarily provided and relevant. -
Current and previous teams/academies. - Competition, season,
appearances, minutes (where available), goals, assists, and
position-relevant statistics. - Match or competition context for
statistics. - Highlight clips with title, date, competition, and
description.

**Basketball-specific fields:** - Primary and secondary position. -
Height and wingspan, if voluntarily provided and relevant. - Preferred
shooting hand, if collected. - Team/academy and competition history. -
Season, appearances, minutes (where available), points, rebounds,
assists, steals, blocks, and shooting percentages where reliable data
exists. - Highlight clips with game, date, competition, and description.

Do not force all metrics to be present. Display "Not provided" or omit
unavailable fields rather than inventing values.

### Design 5 --- Mobile-first experience

**Purpose:** Make the platform practical on smartphones and slower
connections.

**Requirements:** - Responsive layouts for small phones, large phones,
tablets, and desktop. - Simple registration with save-and-resume
capability. - Draft profile support. - Image compression and upload
progress. - Video URL/embed support in MVP to reduce upload and
bandwidth complexity; evaluate direct video uploads after validating
demand. - Clear upload retry and failure states. -
Low-bandwidth-friendly image sizes and lazy loading. - Touch-friendly
controls and readable forms. - No critical action available only on
hover. - Accessible labels and keyboard support when using external
keyboards.

The mobile design should be a responsive version of the same web
application, not a separate product.

------------------------------------------------------------------------

## 6. Additional screens required beyond the five concepts

The five concepts establish the visual direction, but a usable platform
also requires:

1.  Sign up, sign in, email verification, password reset.
2.  Role and sport selection.
3.  Athlete onboarding wizard.
4.  Scout onboarding and verification.
5.  Guardian consent and account association flow where applicable.
6.  Profile edit screens.
7.  Career/team history management.
8.  Statistics entry and evidence/source management.
9.  Media library and video management.
10. Verification submission and review status.
11. Scout search results and filter drawer.
12. Player comparison.
13. Private shortlist management.
14. Connection request inbox and request details.
15. Notifications.
16. Privacy settings and profile preview.
17. Report content/account flow.
18. Admin user management.
19. Admin verification queue.
20. Admin moderation and audit log.
21. Terms, privacy, safeguarding, and help pages.

Every screen must include loading, empty, validation, success, failure,
and permission-denied states where relevant.

------------------------------------------------------------------------

## 7. Functional requirements

### 7.1 Authentication and onboarding

-   Email/password registration and sign-in.
-   Email verification.
-   Password reset.
-   Secure session handling.
-   Role-specific onboarding.
-   Sport selection, supporting one or more sports per athlete if
    product policy allows.
-   Guardian workflow for underage users where required.
-   Prevent a user from escalating their own role.
-   Rate-limit authentication and recovery endpoints.

### 7.2 Athlete profile management

-   Create, save as draft, edit, preview, publish, and deactivate a
    profile.
-   Validate required and optional fields.
-   Support profile visibility settings.
-   Track who changed important information and when.
-   Allow correction requests and account deletion processes consistent
    with legal obligations.
-   Distinguish self-reported from reviewed/verified information.

### 7.3 Statistics and evidence

Each statistics record should include: - Athlete. - Sport. - Season. -
Competition. - Team. - Metric values. - Source type. - Evidence
attachment or source reference where available. - Submission date. -
Verification status. - Reviewer and review date, if reviewed.

Do not mix statistics from different competitions or seasons without
clear labels. Do not treat self-entered statistics as independently
verified.

### 7.4 Media

-   Store media metadata separately from profile data.
-   Support approved image formats and safe file-size limits.
-   Validate file type and scan uploads where supported.
-   Use private object storage and signed URLs for restricted media.
-   Generate thumbnails through a media service or background worker if
    direct video upload is later enabled.
-   For MVP, accept links from supported video providers and display
    them safely.
-   Moderate media before making it public where risk requires it.
-   Record consent and usage rights for uploaded media.

### 7.5 Scout discovery and evaluation

-   Verified scout-only advanced discovery.
-   Search, filters, sorting, and pagination.
-   Private shortlists.
-   Side-by-side comparison using available, comparable fields.
-   Private evaluation notes with organisation-level access controls.
-   Connection requests with a purpose and message.
-   Request status: pending, accepted, declined, withdrawn, expired,
    reported.
-   Guardian/representative involvement for minors as required.
-   No guarantee of trials, scholarships, contracts, or recruitment.

### 7.6 Verification

Use separate verification types: - Email/account verification. - Scout
identity verification. - Organisation verification. - Athlete
identity/guardian review where appropriate. - Career/team/competition
claim review. - Statistics/evidence review.

Possible statuses: - Not submitted - Pending - In review - More
information required - Verified - Rejected - Expired / needs renewal

A verification badge must state what was verified. Avoid a single vague
badge that suggests every profile detail is confirmed.

### 7.7 Administration and moderation

-   Role-based admin access.
-   Review queues and reviewer assignment.
-   Reason codes for decisions.
-   Report and appeal workflow.
-   Suspend/restrict/restore actions.
-   Audit trail for sensitive actions.
-   Configurable sport positions, countries, regions, competitions, and
    metric definitions.
-   Dashboard for registrations, active profiles, verification queue,
    reports, and connection activity.
-   Export only the minimum data needed, with permissions and audit
    logging.

------------------------------------------------------------------------

## 8. Non-functional requirements

### Security

-   Use a maintained authentication library/provider.
-   Enforce server-side authorization on every protected endpoint.
-   Validate all input on the server.
-   Apply rate limiting to authentication, search, uploads, and
    connection requests.
-   Protect against common web vulnerabilities, including injection,
    XSS, CSRF where applicable, insecure direct object references, and
    broken access control.
-   Store secrets in environment variables/secret management, never in
    source control.
-   Use HTTPS in production.
-   Use secure cookies and appropriate session expiry.
-   Log security-relevant events without logging passwords, tokens, or
    unnecessary personal data.

### Privacy and safeguarding

-   Collect only data needed for the product.
-   Do not publicly display home addresses, personal phone numbers,
    school details, or precise live locations.
-   Use age-appropriate onboarding and guardian consent where legally
    required.
-   Restrict adult-to-minor contact and route interactions through
    approved, auditable workflows.
-   Provide report, block/restrict, and escalation processes.
-   Define retention, deletion, correction, and consent-withdrawal
    procedures.
-   Obtain professional review of Nigerian data protection and
    child-safeguarding requirements before public launch.

### Performance and reliability

-   Aim for fast first render and responsive interactions on mid-range
    mobile devices.
-   Use image optimisation, lazy loading, pagination, caching, and
    database indexes.
-   Avoid loading every athlete record at once.
-   Use background jobs for slow tasks.
-   Monitor uptime, API errors, database health, and upload failures.
-   Back up the database and test restoration.

### Accessibility

-   Target WCAG 2.2 AA as a product goal.
-   Support keyboard navigation, focus states, screen readers, labels,
    contrast, and reduced motion.
-   Do not communicate verification or errors through colour alone.

### Maintainability

-   TypeScript across frontend and backend.
-   Shared API contracts and validation schemas where practical.
-   Automated tests for critical flows.
-   Document architecture decisions and deployment procedures.
-   Use database migrations and code review.

------------------------------------------------------------------------

## 9. Recommended technology stack and applications

The recommended stack carries forward the earlier technical direction:
**Next.js + NestJS + TypeScript + PostgreSQL**.

  -----------------------------------------------------------------------
  Need                    Recommended tool        Purpose
  ----------------------- ----------------------- -----------------------
  Product/design          Figma                   Wireframes, design
                                                  system, prototypes,
                                                  responsive layouts

  UI implementation       Next.js + React +       Public website and
                          TypeScript              authenticated portals

  Styling/components      Tailwind CSS +          Consistent accessible
                          shadcn/ui + Radix UI +  interface
                          Lucide                  

  Backend                 NestJS + TypeScript     Modular API, business
                                                  logic, authorization

  Database                PostgreSQL              Relational athlete,
                                                  scout, competition, and
                                                  activity data

  ORM/migrations          Prisma                  Typed database access
                                                  and schema migrations

  Authentication          Auth.js or a managed    Secure sign-in and
                          identity provider       sessions; choose one
                                                  approach and document
                                                  it

  File storage            S3-compatible object    Photos, documents, and
                          storage                 future media assets
                          (e.g. Cloudflare R2 or  
                          AWS S3)                 

  Video for MVP           Approved external video Reduce hosting and
                          links/embeds            transcoding complexity

  API documentation       OpenAPI / Swagger       Document and test
                                                  backend endpoints

  API testing             Postman or Bruno        Manual API testing and
                                                  collections

  Unit/integration tests  Jest or Vitest;         Validate logic and API
                          Supertest for API       behaviour

  End-to-end tests        Playwright              Test real user journeys

  Source control          Git + GitHub            Version control,
                                                  reviews, issue tracking

  CI/CD                   GitHub Actions          Automated lint, tests,
                                                  builds, and deployments

  Frontend hosting        Vercel or equivalent    Deploy Next.js

  Backend hosting         Managed container/app   Deploy NestJS API
                          platform (e.g. Render,  
                          Azure, AWS)             

  Database hosting        Managed PostgreSQL      Backups, monitoring,
                                                  maintenance

  Monitoring              Sentry plus             Errors and performance
                          hosting/database        
                          monitoring              

  Product analytics       Privacy-conscious       Understand funnel and
                          analytics               feature use

  Planning                GitHub Projects,        Backlog, sprint
                          Linear, or Jira         planning, issue
                                                  tracking

  Documentation           Markdown in repository  PRD, architecture,
                                                  setup, API, runbooks
  -----------------------------------------------------------------------

**Do not adopt every alternative at once.** Select one provider for each
responsibility, record the decision, and keep the application portable
where reasonable.

### Why this architecture

-   Next.js is suited to the public discovery experience, SEO-friendly
    player pages, and authenticated web dashboards.
-   NestJS provides a structured TypeScript backend for role-based
    access, validation, modules, and API growth.
-   PostgreSQL fits relational data such as users, athletes, teams,
    seasons, competitions, statistics, verification records, and
    connection requests.
-   Prisma provides typed queries and controlled migrations.
-   Object storage keeps large media files out of the relational
    database.

Start with a **modular monolith backend**, not microservices. Separate
modules cleanly and extract services only when actual scale or
operational needs justify it.

------------------------------------------------------------------------

## 10. High-level system architecture

``` text
Athlete / Scout / Admin Browser
              |
         Next.js Web App
              |
       HTTPS REST API
              |
          NestJS API
     /       |        \
 Auth &    Domain     Background
 Access    Modules    Jobs
              |
       PostgreSQL DB
              |
     S3-compatible Storage
              |
   External Video Providers
```

### Suggested backend modules

-   AuthModule
-   UsersModule
-   RolesPermissionsModule
-   AthletesModule
-   SportsModule
-   FootballModule
-   BasketballModule
-   TeamsModule
-   AcademiesModule
-   CompetitionsModule
-   SeasonsModule
-   StatisticsModule
-   MediaModule
-   VerificationModule
-   ScoutsModule
-   ShortlistsModule
-   ComparisonsModule
-   ConnectionRequestsModule
-   NotificationsModule
-   ReportsModerationModule
-   AdminModule
-   AuditLogsModule
-   AnalyticsModule

Keep sport-specific data in sport-specific domain modules while reusing
common identity, athlete, media, verification, and discovery
infrastructure.

------------------------------------------------------------------------

## 11. Initial data model

This is a starting model. Confirm exact fields during discovery and
database design.

### Core entities

-   `User`: login identity, email, account status, timestamps.
-   `Role`: athlete, scout, guardian, organisation representative,
    admin.
-   `UserRole`: user-to-role assignment.
-   `Athlete`: user association, public display name, date-of-birth
    handling, country, region, bio, visibility, status.
-   `Sport`: football, basketball.
-   `AthleteSport`: athlete, sport, primary/secondary status,
    sport-specific profile reference.
-   `FootballProfile`: preferred foot, positions, relevant physical
    attributes.
-   `BasketballProfile`: positions, relevant physical attributes,
    preferred shooting hand.
-   `Position`: sport-specific position reference.
-   `Team`: team or academy identity.
-   `AthleteTeamHistory`: athlete, team, role, start/end dates,
    evidence, review status.
-   `Competition`: name, organiser, country, level.
-   `Season`: label and dates.
-   `AthleteSeasonStatistics`: athlete, sport, team, competition,
    season, metric values, source, verification state.
-   `MediaAsset`: owner, media type, storage key or provider URL, title,
    visibility, moderation state, rights/consent metadata.
-   `VerificationCase`: subject, verification type, submitted evidence,
    status, reviewer, decision reason, timestamps.
-   `ScoutProfile`: professional details, organisation, verification
    status.
-   `Organisation`: name, type, country, website, verification status.
-   `Shortlist`: owner, name, visibility.
-   `ShortlistAthlete`: shortlist, athlete, notes, date added.
-   `Comparison`: owner, athlete references, created date (optional
    saved comparison).
-   `ConnectionRequest`: requester, recipient, purpose, status,
    safety/guardian workflow fields.
-   `Notification`: recipient, type, payload reference, read state.
-   `Report`: reporter, reported subject, category, description, status.
-   `GuardianRelationship`: guardian, minor athlete, consent status,
    evidence, timestamps.
-   `AuditLog`: actor, action, entity, entity ID, timestamp, safe
    metadata.

### Data modelling rules

-   Use UUIDs or another non-sequential public identifier strategy.
-   Store timestamps in UTC.
-   Use reference tables for sports, positions, countries, regions,
    competitions, and metric definitions.
-   Keep statistics season- and competition-specific.
-   Store large media files in object storage, not PostgreSQL blobs.
-   Use explicit verification states and evidence references.
-   Keep private data separate from public profile responses.
-   Design deletion and retention behaviour before launch.
-   Do not expose internal database IDs or sensitive fields through
    public APIs.

------------------------------------------------------------------------

## 12. API design outline

Use versioned REST endpoints initially, for example `/api/v1`.

### Authentication and users

-   `POST /auth/register`
-   `POST /auth/login`
-   `POST /auth/logout`
-   `POST /auth/forgot-password`
-   `POST /auth/reset-password`
-   `GET /users/me`
-   `PATCH /users/me`

### Athletes

-   `POST /athletes`
-   `GET /athletes/me`
-   `PATCH /athletes/me`
-   `GET /athletes/:publicId`
-   `GET /athletes` (public-safe search)
-   `POST /athletes/:id/publish`
-   `POST /athletes/:id/deactivate`

### Sport profiles

-   `PUT /athletes/me/football-profile`
-   `PUT /athletes/me/basketball-profile`
-   `GET /sports`
-   `GET /sports/:sport/positions`

### Career and statistics

-   `POST /athletes/me/team-history`
-   `PATCH /athletes/me/team-history/:id`
-   `POST /athletes/me/statistics`
-   `GET /athletes/:id/statistics`

### Media

-   `POST /media/upload-intent` (if direct upload is enabled)
-   `POST /media`
-   `GET /athletes/:id/media`
-   `DELETE /media/:id`

### Scouts and connections

-   `POST /scouts/profile`
-   `POST /scouts/verification`
-   `GET /scouts/discover`
-   `POST /shortlists`
-   `POST /shortlists/:id/athletes`
-   `POST /connections`
-   `GET /connections`
-   `PATCH /connections/:id`

### Administration

-   `GET /admin/verifications`
-   `PATCH /admin/verifications/:id`
-   `GET /admin/reports`
-   `PATCH /admin/reports/:id`
-   `GET /admin/audit-logs`

All endpoints require documented authentication and authorization rules.
Public endpoints must return a deliberately defined public DTO, never
the raw database entity.

------------------------------------------------------------------------

## 13. Search, filters, and discovery logic

MVP search can use PostgreSQL indexes and full-text/trigram search as
appropriate. Avoid adding a separate search engine until measured query
volume or relevance requirements justify it.

Requirements: - Search only profiles that are published and visible to
the requesting user. - Apply authorization before returning results. -
Support sport-specific filters. - Paginate and cap page sizes. - Add
indexes for commonly combined filters. - Provide stable sorting. - Track
search performance and slow queries. - Make ranking criteria
transparent. Initially use relevance to the query and selected filters,
not an opaque "talent score."

Potential future improvements: - Dedicated search engine. -
Scout-defined saved searches. - Alerts when new matching profiles
appear. - Structured evaluation templates. - Competition and team-level
discovery.

------------------------------------------------------------------------

## 14. Design system and visual implementation

### Brand direction

-   Brand name: TalentHub (working name; confirm naming and trademark
    availability before launch).
-   Personality: credible, ambitious, inclusive, modern, African,
    athlete-first.
-   Primary palette: deep emerald/green.
-   Supporting palette: charcoal, white, neutral greys.
-   Accent: basketball orange, used selectively; football should not be
    visually coded only by orange.
-   Typography: modern sans-serif with strong headings and highly
    readable body text.
-   Imagery: authentic, consented football and basketball photography
    representing African athletes.

### Components to build

-   Header, footer, responsive navigation.
-   Sport switcher.
-   Buttons, links, form fields, selects, checkboxes, radio groups.
-   Athlete cards and compact athlete rows.
-   Profile header and verification badges.
-   Statistic cards and data tables.
-   Video/media cards.
-   Search bar, filter drawer, sort control, pagination.
-   Dashboard metric cards.
-   Activity feed.
-   Connection request cards.
-   Status banners and alerts.
-   Confirmation dialogs and accessible modals.
-   Empty/loading/error states.
-   Toast notifications.
-   Admin tables and review panels.

### Design tokens

Define colours, typography scale, spacing, radii, shadows, breakpoints,
focus rings, and component states in Figma and the codebase. Avoid
hardcoding slightly different colours and spacing values across pages.

------------------------------------------------------------------------

## 15. Detailed development phases

### Phase 0 --- Product discovery and validation

Deliverables: - Confirm target users and launch geography. - Interview
players, guardians, coaches, academy operators, and scouts. - Validate
which information scouts actually use. - Define verification policy and
safeguarding workflow. - Confirm legal/privacy review requirements. -
Finalise MVP scope and acceptance criteria. - Confirm brand name and
domain availability.

Exit criteria: approved scope, user journeys, field definitions, safety
policy outline, and prioritised backlog.

### Phase 1 --- UX and UI design

Tasks: 1. Map athlete, scout, guardian, and admin journeys. 2. Create
sitemap and information architecture. 3. Create low-fidelity wireframes
for all required screens. 4. Design the five core concepts in a
consistent system. 5. Create responsive desktop/tablet/mobile layouts.
6. Prototype registration, profile creation, discovery, and connection
request flows. 7. Run usability reviews with representative users. 8.
Create a Figma component library and design tokens. 9. Prepare developer
handoff with component states and interaction notes.

Exit criteria: reviewed clickable prototype and approved design system.

### Phase 2 --- Repository and engineering foundation

Tasks: 1. Create GitHub repository and branch protection. 2. Set up
Next.js TypeScript frontend. 3. Set up NestJS TypeScript backend. 4.
Configure PostgreSQL and Prisma. 5. Establish environment variable
strategy. 6. Configure linting, formatting, and type checking. 7. Set up
API documentation. 8. Configure CI to run checks on every pull request.
9. Add error monitoring and structured logging. 10. Create development,
staging, and production environments.

Exit criteria: frontend and backend deploy successfully; database
migrations run; CI is green.

### Phase 3 --- Authentication, roles, and safeguarding foundation

Tasks: 1. Implement registration, sign-in, sign-out, email verification,
and password reset. 2. Implement role assignment and server-side guards.
3. Implement athlete/scout onboarding. 4. Implement guardian
relationship and consent workflow where required. 5. Implement privacy
settings and account status. 6. Add rate limits and audit events. 7.
Test that users cannot access other users' private records.

Exit criteria: role-based journeys work and authorization tests pass.

### Phase 4 --- Football MVP

Tasks: 1. Build football athlete profile creation. 2. Build football
positions and reference data. 3. Build team and career history. 4. Build
season/competition statistics. 5. Build highlight video links and photo
metadata. 6. Build profile preview and publishing. 7. Build public
football profile pages. 8. Build football discovery search and filters.
9. Build profile verification submission and admin review. 10. Build
scout verification and scout profile.

Exit criteria: a player can publish an approved profile and a verified
scout can discover it within permitted access rules.

### Phase 5 --- Scout tools and connection workflows

Tasks: 1. Build shortlists. 2. Build profile comparison. 3. Build
connection requests and status handling. 4. Add guardian/representative
routing for minors as required. 5. Add notifications. 6. Add private
evaluation notes. 7. Add reporting and moderation tools.

Exit criteria: end-to-end scout discovery and safe connection flow
passes acceptance tests.

### Phase 6 --- Admin and operational readiness

Tasks: 1. Build admin dashboard. 2. Build user and role management. 3.
Build verification queues. 4. Build media/report moderation. 5. Build
audit log views. 6. Build reference-data management. 7. Configure
backups and test restoration. 8. Create support and incident runbooks.

Exit criteria: administrators can operate the platform without direct
database edits for normal workflows.

### Phase 7 --- Basketball division

Tasks: 1. Add basketball-specific positions and profile schema. 2. Add
basketball statistics and metric definitions. 3. Add basketball profile
editor and profile view. 4. Add basketball filters and discovery. 5. Add
basketball-specific dashboard summaries. 6. Add basketball test data and
usability checks. 7. Confirm shared features work for both sports.

Exit criteria: a basketball player can complete the same core journey
without football-specific fields appearing incorrectly.

### Phase 8 --- QA, pilot, and launch

Tasks: 1. Unit, integration, and end-to-end tests. 2. Cross-browser and
responsive testing. 3. Accessibility review. 4. Security review and
penetration testing by qualified professionals. 5. Privacy and
safeguarding review. 6. Load testing for search and profile pages. 7.
Test media upload/link handling. 8. Pilot with a small group of players
and verified scouts. 9. Fix pilot feedback and critical defects. 10.
Publish terms, privacy notice, safeguarding policy, and support
contacts. 11. Launch gradually and monitor.

Exit criteria: critical flows pass, no unresolved critical
security/safeguarding defects, support processes are ready, and
backups/monitoring are active.

------------------------------------------------------------------------

## 16. Testing strategy and acceptance criteria

### Critical end-to-end journeys

**Athlete** 1. Register. 2. Verify email. 3. Complete onboarding. 4. Add
football profile. 5. Add team history and statistics. 6. Add highlight
link. 7. Submit verification. 8. Preview and publish when eligible. 9.
Review a connection request through the correct safety workflow.

**Scout** 1. Register. 2. Submit identity and organisation details. 3.
Wait for verification. 4. Access discovery after approval. 5. Filter
footballers. 6. Open a profile. 7. Save to shortlist. 8. Compare
selected players. 9. Submit a connection request. 10. Track request
status.

**Administrator** 1. Sign in with admin role. 2. Review scout
verification. 3. Approve, reject, or request more information with a
reason. 4. Review athlete evidence. 5. Moderate a report. 6. Inspect
audit history.

### Acceptance criteria

-   A user cannot access a role-restricted page or API by changing a URL
    or request payload.
-   A public visitor cannot retrieve private contact, guardian, or
    evidence data.
-   A scout cannot access advanced discovery until verified.
-   Statistics always show sport, season, competition, and
    verification/source context where available.
-   Search results only contain published profiles visible to that
    requester.
-   Profile edits are validated server-side.
-   Uploads are restricted by type and size and cannot execute as
    application code.
-   Connection requests follow the applicable minor-safety workflow.
-   Admin decisions record actor, timestamp, and reason.
-   Core screens work at mobile widths without horizontal overflow.
-   Critical forms have accessible labels and useful validation
    messages.

------------------------------------------------------------------------

## 17. Deployment and environments

Use separate environments: - Local development - Shared development or
preview - Staging - Production

Production checklist: - Domain and HTTPS. - Secure environment
variables. - Managed PostgreSQL with backups. - Object storage with
access policies. - Database migrations run as a controlled deployment
step. - CI/CD with protected production deployment. - Error and uptime
monitoring. - Rate limiting and abuse controls. - Security headers and
CORS policy. - Privacy policy, terms, safeguarding policy, and support
process. - Tested database restoration procedure.

Keep frontend, API, and database deployable independently, but avoid
premature distributed infrastructure.

------------------------------------------------------------------------

## 18. Risks and mitigations

  -----------------------------------------------------------------------
  Risk                                Mitigation
  ----------------------------------- -----------------------------------
  Fake players or fabricated          Evidence fields, review queues,
  statistics                          clear self-reported labels,
                                      reporting

  Fake scouts or recruitment scams    Identity and organisation
                                      verification, monitored requests,
                                      report workflow

  Harm to minors or inappropriate     Guardian workflows, restricted
  contact                             communication, moderation,
                                      safeguarding policy

  Low-quality or incomplete data      Guided onboarding, required core
                                      fields, profile completeness
                                      guidance

  Poor network and expensive data     Mobile-first design, image
                                      optimisation, video links for MVP,
                                      resumable forms

  Unclear statistic comparisons       Competition/season context and
                                      sport-specific metric definitions

  Scope creep                         Football MVP first; basketball
                                      after shared foundation is stable

  Infrastructure cost                 Modular monolith, managed services,
                                      usage limits, monitoring

  Privacy breach                      Data minimisation, least privilege,
                                      private storage, audit logs,
                                      security review

  Low scout adoption                  Validate with scouts early and
                                      prioritise useful filters and
                                      trustworthy evidence
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 19. Open decisions to resolve before implementation

1.  Final brand name and domain.
2.  Minimum age policy and exact guardian-consent process.
3.  Which scout identity documents and organisation evidence are
    acceptable.
4.  Which football statistics are mandatory versus optional.
5.  Initial list of supported competitions and team/academy data.
6.  Whether athletes can create both football and basketball profiles
    under one account.
7.  Which video providers are supported in MVP.
8.  Whether profile verification is free, paid, or invitation-based. Do
    not introduce payment until the trust model and demand are
    validated.
9.  Whether academies/clubs are included in MVP or a later phase.
10. Public profile visibility defaults and data-retention policy.

------------------------------------------------------------------------

# 20. AI-assisted implementation prompts

Use these prompts with a coding assistant in your development
environment. Work phase by phase. Do not ask an AI tool to generate the
entire production system in one pass without reviewing architecture,
security, and tests.

## Prompt 1 --- Product architect and technical planning

You are a senior product architect and full-stack technical lead. Build
a responsive web platform called TalentHub, a Nigerian-first sports
talent discovery platform. Football is the primary sport and must be
implemented first. Basketball is the second sport and must fit into the
same architecture.

Read the complete PRD before proposing implementation. Produce: - User
journeys and permissions matrix. - Sitemap and screen inventory. -
Domain model and entity relationships. - Backend module boundaries. -
API endpoint specification. - Security, privacy, and safeguarding
design. - Milestones, dependencies, acceptance criteria, and risks.

Use Next.js, React, TypeScript, Tailwind CSS, shadcn/ui, NestJS,
PostgreSQL, and Prisma. Recommend a modular monolith. Do not invent
unapproved requirements. Identify unresolved decisions instead of
guessing. Do not begin large-scale code generation until the plan is
reviewed.

## Prompt 2 --- Figma UX/UI design

Act as a senior product designer for a premium sports technology
platform. Design TalentHub for emerging African athletes, starting with
Nigerian footballers and later basketball players.

Create a complete Figma design system and responsive prototype.
Include: 1. Public landing page. 2. Athlete dashboard. 3. Talent
discovery/search page. 4. Individual athlete profile. 5. Mobile-first
experience. 6. Sign-up and role onboarding. 7. Scout dashboard and
verification. 8. Shortlists and player comparison. 9. Connection
requests. 10. Admin dashboard and verification queue.

Use deep emerald green, charcoal, white, neutral greys, and restrained
orange accents. Make football the first and most prominent sport, with a
clear basketball entry point. Use authentic, appropriately licensed
sports imagery. Design desktop, tablet, and mobile states. Include
empty, loading, error, disabled, success, validation, and
permission-denied states. Prioritise accessibility, clarity, trust, and
easy use on low-to-mid-range smartphones.

Do not fabricate player statistics, testimonials, user counts, club
affiliations, or verification claims. Use clearly labelled sample data
in prototypes.

## Prompt 3 --- Frontend foundation

Act as a senior Next.js engineer. Implement the approved TalentHub Figma
designs using Next.js App Router, React, TypeScript, Tailwind CSS,
shadcn/ui, Radix UI, and Lucide icons.

Requirements: - Establish a scalable folder structure by route, feature,
component, hook, service, type, and utility. - Build the shared design
tokens and reusable components. - Build responsive public layouts and
authenticated athlete, scout, and admin layouts. - Build sport-aware
navigation with Football as the default and Basketball as the second
sport. - Use typed API clients and explicit loading/error/empty
states. - Keep business logic out of presentation components. - Use
accessible forms and controls. - Avoid unnecessary useEffect; use the
appropriate server/client data-fetching approach. - Do not hardcode
backend data or fake success states. - Add component and end-to-end
tests for critical journeys. - Follow the approved API contract. If an
endpoint is not ready, use a clearly isolated mock adapter and label it
as temporary.

Before coding, inspect the existing repository and report its structure.
Preserve existing conventions unless there is a documented reason to
change them.

## Prompt 4 --- Backend foundation

Act as a senior NestJS and PostgreSQL engineer. Build TalentHub's
backend as a modular monolith using NestJS, TypeScript, PostgreSQL, and
Prisma.

Implement: - Configuration and environment validation. - Authentication
integration. - Role-based access control and guards. - DTO validation
and consistent error responses. - Swagger/OpenAPI documentation. -
Structured logging and audit events. - Database migrations and seed
data. - Rate limiting and secure defaults. - Health checks. - Unit and
integration tests.

Create clean modules for users, roles, athletes, sports, football,
basketball, teams, competitions, statistics, media, verification,
scouts, shortlists, connections, notifications, reports, administration,
and audit logs. Implement only the modules required by the approved
milestone. Do not create microservices. Never expose raw database
entities as public API responses.

## Prompt 5 --- Football athlete profiles

Implement the Football athlete profile journey according to the PRD.

Include: - Guided onboarding and draft saving. - Public display name and
privacy-safe location. - Primary and secondary playing positions. -
Preferred foot. - Optional relevant physical attributes. - Team and
academy history. - Competition and season records. - Statistics with
source and verification state. - Highlight video links and approved
photos. - Achievements. - Preview, visibility, and publish controls.

Validate all input on the server. Distinguish self-reported data from
reviewed/verified information. Ensure public profile responses exclude
private data. Add tests for validation, permissions, profile visibility,
and edits.

## Prompt 6 --- Scout portal and discovery

Implement the scout portal. A scout must complete account onboarding and
pass the required verification process before advanced discovery is
enabled.

Build: - Scout professional profile. - Identity/organisation
verification submission and status. - Football player discovery. -
Search and filters for position, age band, region, team, competition,
verification status, and media availability. - Pagination and
transparent sorting. - Player detail view. - Private shortlists. -
Player comparison. - Private evaluation notes. - Connection requests and
request status.

Enforce permissions in the backend, not only in the UI. Never reveal
private athlete contact information. Apply the guardian/minor workflow
wherever required. Include tests for unverified scouts and unauthorised
access.

## Prompt 7 --- Verification, moderation, and safeguarding

Implement the platform's verification and safety workflows.

Include separate verification types for scout identity, organisation,
athlete identity/guardian review where applicable, career history, and
statistics/evidence. Provide statuses for pending, in review, more
information required, verified, rejected, and expired.

Build admin review queues, reviewer notes, decision reasons, appeals or
resubmission where appropriate, content reports, account restrictions,
audit history, and notification events.

Implement least-privilege permissions. Ensure adult-to-minor contact
follows the approved safeguarding policy and guardian workflow. Do not
create unrestricted direct messaging. Flag unresolved policy questions
for human review rather than making legal assumptions.

## Prompt 8 --- Basketball division

Extend the existing TalentHub platform to support basketball as the
second sport without duplicating shared platform functionality.

Implement basketball-specific: - Positions. - Athlete profile fields. -
Team and competition history. - Season statistics: appearances, minutes
where available, points, rebounds, assists, steals, blocks, and shooting
metrics where reliable. - Highlight video metadata. - Discovery
filters. - Profile presentation and dashboard summaries.

Reuse authentication, athlete identity, media, verification, scout
accounts, shortlists, connections, notifications, and administration.
Keep football-specific fields out of basketball forms and vice versa.
Add migration, API, UI, and end-to-end tests.

## Prompt 9 --- QA and release readiness

Act as a senior QA and application security engineer. Review TalentHub
against the PRD.

Test: - Athlete registration and profile creation. - Football and
basketball profile separation. - Scout verification and discovery
access. - Search filters and pagination. - Statistics and evidence
context. - Media access and moderation. - Shortlists and comparison. -
Connection requests and minor-safety workflows. - Admin permissions and
audit logs. - Privacy and account controls. - Mobile responsiveness and
accessibility.

Run unit, integration, and Playwright end-to-end tests. Review
authentication, authorization, input validation, rate limiting, file
handling, secrets, CORS, security headers, and insecure direct object
references. Report findings by severity with reproduction steps and
recommended fixes. Do not claim the application is secure merely because
automated tests pass. Identify issues requiring specialist penetration
testing, legal review, or safeguarding review.

## Prompt 10 --- Deployment and operations

Prepare TalentHub for controlled production launch.

Set up: - Separate development, staging, and production environments. -
Frontend and backend deployment pipelines. - Managed PostgreSQL and
migration process. - Object storage permissions. - HTTPS, environment
secrets, CORS, and security headers. - Error monitoring, logs, uptime
checks, and alerts. - Database backups and a tested restoration
procedure. - Rate limits and abuse monitoring. - Rollback instructions
and incident runbooks. - Production smoke tests.

Document all required environment variables without including real
secrets. Use GitHub Actions for CI/CD. Do not deploy unreviewed database
migrations or expose staging services publicly without access controls.

------------------------------------------------------------------------

## 21. Definition of MVP complete

The first public MVP is ready only when:

-   A footballer can register, create, edit, and publish an approved
    profile.
-   A footballer can add career history, statistics, and highlight
    media.
-   A scout can register and complete verification.
-   A verified scout can discover and filter visible football profiles.
-   A scout can save a shortlist and submit a safe connection request.
-   Administrators can review verification submissions and reports.
-   Privacy, safeguarding, and consent workflows have been reviewed and
    implemented.
-   The platform is responsive and usable on mobile.
-   Critical automated tests pass.
-   Monitoring, backups, support, and incident procedures are
    operational.

Basketball follows on the same foundation as the second sport release.

**Product direction:** Build trust and useful discovery first. More
sports, advanced analytics, AI-assisted evaluation, and native mobile
applications should follow only after the core platform is used and
validated by real athletes and scouts.
