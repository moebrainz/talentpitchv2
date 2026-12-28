# Architecture

```
browser ── proxy (HTTPS) ── web (Next.js) ── api (NestJS) ── PostgreSQL
                                                  ├── private file storage (S3-compatible)
                                                  └── email (SMTP)
```

The browser only talks to the web address. The web server passes `/api/v1/*` on to the API, so session cookies stay first-party and the API does not need to be public.

On Vercel both run in one project. `vercel.json` sends `/api/v1/*` straight to the API and everything else to the site, and the site's own server reaches the API over a private address. See [VERCEL.md](VERCEL.md).

## Where things are decided

- **Who can see or manage an athlete:** `apps/api/src/platform/access.service.ts`. Every search, list and profile read uses its filter. Screens hide what a person cannot use, but only the API enforces it.
- **What input is allowed:** the zod schemas in `packages/shared`. The API validates with them, and the site uses the same limits and option lists.
- **Policy values** such as minimum age and request expiry: the settings screen in the admin area, stored in `site_settings`.

## Choices worth knowing

| Choice                                        | Reason                                                                                                                                                                               |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| One API and one database                      | The PRD asks to avoid premature distributed infrastructure. Modules follow the product areas, so one can be split out later.                                                         |
| Better Auth inside the API                    | It owns password hashing and sessions. Our own `/auth` routes sit in front, so rules such as same answers for unknown emails and account status are ours.                            |
| Shared sport foundation with per-sport tables | `athletes` holds what every sport needs. `football_profiles` and `basketball_profiles` hold the rest. Statistics are defined in `metric_definitions`, so a new sport is mostly data. |
| Search in PostgreSQL                          | Enough for the expected size. A search service can come later without changing the site.                                                                                             |
| Emails go through a table first               | Saved in the same database as the change that caused them, then sent by a job that retries. Nothing is lost when the mail service is down.                                           |
| Append-only audit log                         | A database trigger refuses updates and deletes, whatever the application does.                                                                                                       |
| Photos are re-encoded                         | Removes location data and anything hidden in the file.                                                                                                                               |
| Highlights are links                          | YouTube and Vimeo only. Video hosting was left out of the first version.                                                                                                             |
| Pages are never cached between people         | What a page shows depends on who is asking.                                                                                                                                          |

## What differs between hosts

| Part            | Ordinary server                   | Vercel test site                                                        |
| --------------- | --------------------------------- | ----------------------------------------------------------------------- |
| Uploaded files  | S3-compatible storage             | The `stored_files` table (`STORAGE_DRIVER=database`), or S3 when set    |
| Email           | SMTP, sent every 5 seconds        | Not sent (`TEST_MODE`). Super administrators read it under Test mailbox |
| Background jobs | Timers inside the API, every hour | `GET /api/v1/jobs/run` once a day, protected by `CRON_SECRET`           |
| Migrations      | A step of the deploy script       | Part of the API build (`apps/api/vercel-build.mjs`)                     |

For Vercel, `apps/api/bundle.mjs` packs the API into one file, `dist/main.js`. Vercel's loader cannot `require()` ES modules, which plain Node can and some libraries do. The build then starts that file once and fails if it does not answer.

## Versions held back

- Prisma 7, because Better Auth does not support 8 yet.
- TypeScript 6, because typescript-eslint does not support 7 yet.

## Limits of this design

- Rate limits are counted in the memory of each API process. With several API instances each has its own count, so move them to Redis before scaling out.
- Files pass through the API on upload. This suits photos and documents, not video.

## API conventions

- All routes are under `/api/v1`. The full list is at `/api/docs` outside production.
- Lists take `page` and `pageSize` and return `items`, `total`, `page` and `pageSize`.
- Errors look like `{ statusCode, code, message, fieldErrors?, requestId }`. `message` can be shown to people. `requestId` finds the request in the logs.
- Changes must come from the site's own address (`WEB_URL`), which protects against cross-site requests.
