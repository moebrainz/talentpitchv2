# Deployment

This is for a server of your own, such as a VPS. For a test site on Vercel, see [VERCEL.md](VERCEL.md).

Local, staging and production are separate: each has its own server, database, storage bucket, secrets and email sender. Never copy production data to another environment.

The files in `deploy/` run one environment on one server with Docker, with a managed PostgreSQL 16 database and S3-compatible storage outside it. No hosting provider has been chosen, so anything that can run two containers behind HTTPS also works.

## What each environment needs

1. A server with Docker, and a domain name pointing at it. Ports 80 and 443 open, nothing else public.
2. A managed PostgreSQL 16 database with daily backups and point-in-time recovery, reachable only from the server.
3. A **private** storage bucket and a key limited to reading, writing and deleting in that bucket. People reach files only through signed links that stop working within two hours.
4. An SMTP service, with SPF, DKIM and DMARC set up for the sending domain.

## Settings

Three files beside `compose.yaml` on the server, readable only by the deploying user (`chmod 600`):

- `.env`: copy `deploy/.env.example`.
- `api.env` and `web.env`: see below. If a value contains `$`, put the value in single quotes.

`api.env`:

| Name                                                                                | Needed | Meaning                                                                |
| ----------------------------------------------------------------------------------- | ------ | ---------------------------------------------------------------------- |
| `NODE_ENV`                                                                          | Yes    | `production`, on staging too                                           |
| `DATABASE_URL`                                                                      | Yes    | Add `?sslmode=verify-full` when the provider supports it               |
| `WEB_URL`                                                                           | Yes    | Public address, starting with `https://`                               |
| `AUTH_SECRET`                                                                       | Yes    | `openssl rand -base64 32`. Changing it signs everyone out              |
| `SIGNING_SECRET`                                                                    | Yes    | Another random value, different from `AUTH_SECRET`                     |
| `SMTP_URL`                                                                          | Yes    | Such as `smtps://user:password@smtp.example.com`                       |
| `EMAIL_FROM`                                                                        | Yes    | Such as `unboxtalent <no-reply@your-domain>`                           |
| `STORAGE_DRIVER`                                                                    | Yes    | `s3`                                                                   |
| `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Yes    | Leave `S3_ENDPOINT` out for AWS itself                                 |
| `TRUST_PROXY_HOPS`                                                                  | No     | `1` for the setup in `deploy/`                                         |
| `LOG_LEVEL`                                                                         | No     | `info`                                                                 |
| `SENTRY_DSN`                                                                        | No     | Error monitoring. Personal data collection is switched off in the code |

`web.env`:

| Name                                  | Needed | Meaning                                                                                                                           |
| ------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `SITE_URL`                            | Yes    | Same as `WEB_URL`                                                                                                                 |
| `MEDIA_ORIGIN`                        | Yes    | Address that signed file links start with, such as `https://<bucket>.s3.<region>.amazonaws.com`. Photos stay blank if it is wrong |
| `SUPPORT_EMAIL`, `SAFEGUARDING_EMAIL` | Yes    | Mailboxes that someone reads. Empty ones are not shown                                                                            |

`API_URL` is different: Next.js fixes it while building, so it is a build argument of `docker/web.Dockerfile`. The default, `http://api:4000`, matches `deploy/compose.yaml`.

### The proxy matters

Rate limits depend on the visitor's address in `X-Forwarded-For`. The proxy must **replace** whatever the visitor sent, as Caddy does. Do not expose the web or API container directly, because anyone could then invent an address. If you add another proxy or CDN in front, configure it as trusted in Caddy and check the limits again.

## First deployment

1. On the server, create the folder `~/unboxtalent` with the three settings files, and sign in to the image registry with a read-only token: `docker login ghcr.io`.
2. In GitHub, create the environments `staging` and `production`. On `production`, require a reviewer. In each, set:
   - Variables: `SITE_URL`, `SSH_HOST`, `SSH_USER`
   - Secrets: `SSH_KEY`, `SSH_KNOWN_HOSTS` (from `ssh-keyscan`, compared with the server's own fingerprint), and on staging `SMOKE_AUTH` as `user:password`
3. Protect the `main` branch: pull requests only, with both CI checks passing.
4. Run the **Deploy** workflow for staging with the migrations box ticked.
5. Sign up on the site, confirm the email, then on the server run
   `IMAGE_TAG=<commit> docker compose run --rm api node dist/cli/create-admin.js you@your-domain`.
6. Upload a photo and open it, to check storage and `MEDIA_ORIGIN`.

Staging uses `Caddyfile.staging`, which asks for a shared password and keeps search engines out.

## Later deployments

Run the **Deploy** workflow from `main`. It refuses commits that have not passed CI. If a database migration is waiting it stops, unless you tick the box to say you reviewed it, in which case it backs up first. It waits for the new version to be healthy, puts the previous one back if it is not, and then checks the live site.

Migrations are not undone when a version is rolled back. Write them so that the previous version still works: add first, and remove in a later release.

## Backups

- The managed database's own backups and point-in-time recovery are the main protection. Keep at least 14 days.
- Also keep a copy elsewhere. Run daily on the server, then copy the file to storage in another account:
  `IMAGE_TAG=unused BACKUP_UID=$(id -u) docker compose run --rm -T backup`
- Turn on versioning in the storage bucket, with old versions removed after 30 days, so that erased accounts do not linger.
- Backups contain birth dates and guardian details. Encrypt them, limit who can read them and delete them on schedule.
- Practise a restore every three months. See [the runbook](RUNBOOKS.md#restore-the-database).

## Monitoring

| Watch                | How                                                                                                                                                                            | Alert when                                                             |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| Site and database    | An outside uptime service on `/api/v1/health/ready`, every minute                                                                                                              | It fails twice in a row                                                |
| Errors               | Sentry, with `SENTRY_DSN`                                                                                                                                                      | A new error appears, or the rate jumps                                 |
| Email                | `SELECT count(*) FILTER (WHERE "failedAt" IS NOT NULL) AS failed, min("createdAt") FILTER (WHERE "sentAt" IS NULL AND "failedAt" IS NULL) AS oldest_waiting FROM email_outbox` | Failures appear, or the oldest message has waited more than 10 minutes |
| Safeguarding reports | Admin area, Reports                                                                                                                                                            | A child safety report is open for more than an hour                    |
| Abuse                | Count of 429 and 401 responses in the API logs                                                                                                                                 | Well above the usual level                                             |
| Database             | The provider's own alerts                                                                                                                                                      | Disk above 80%, or connections close to the limit                      |

Logs are JSON on standard output. They hold request ids, paths and results, not cookies or request bodies. Send them to a log service with a short retention.
