# Runbooks

Fill in before launch: who is on call, who leads on safeguarding, and how to reach the hosting, database, storage and email providers.

## A child may be at risk

This comes before everything else.

1. If someone is in immediate danger, contact the local emergency services.
2. Tell the safeguarding lead at once.
3. Restrict the profile (Admin, Athletes) and suspend the account that is reported (Admin, Users). Both take effect immediately. A suspended person can only open their own account page.
4. Do not delete anything. Reports, requests and the audit log are evidence.
5. Do not question the child or warn the person reported. Follow the lead's advice on contacting authorities.
6. Record what was done, and when, in the report.

## Personal data may have leaked

1. Stop the cause: suspend the account, revoke the key, or take the site down with `docker compose stop proxy`.
2. Write down when it was found, what was exposed and whose data it is. Keep the logs.
3. Change every secret that could be affected. A new `AUTH_SECRET` signs everyone out.
4. Tell the person responsible for data protection straight away. Legal deadlines to notify can be as short as 72 hours.
5. Review afterwards what allowed it.

## The site is down

1. Open `/api/v1/health/live`, then `/api/v1/health/ready`. If only the second fails, the database cannot be reached: check the provider's status and connection limit.
2. On the server: `docker compose ps` and `docker compose logs --tail 200 api web proxy`.
3. If it began with a deployment, roll back.

## Roll back

On the server: `./deploy.sh <previous commit>`. The last successful one is `IMAGE_TAG` in `.env`, and earlier ones are in the Deploy workflow's history. The database is not changed. If a migration itself is the problem, write a new migration that corrects it.

## Restore the database

A restore always goes into a new, empty database, so nothing is overwritten.

1. Stop writes: `docker compose stop web api`.
2. Prefer the provider's point-in-time recovery to a moment before the problem.
3. To use a file instead, create an empty database and run:
   `TARGET_DATABASE_URL=<new database> scripts/restore.sh <file.dump>`
   It checks the file, restores all or nothing, and prints the number of users and athletes and the last audit entry. Check that these are what you expect.
4. Point `DATABASE_URL` in `api.env` at the new database, then `docker compose up -d`.
5. Run `scripts/smoke.sh <site address>`.
6. People who asked to be erased after the backup was made are back. Find them as `user.purged` and `user.deletion_requested` in the audit log of the old database, and erase them again.

To rehearse without touching anything live:
`SOURCE_DATABASE_URL=<staging> TARGET_DATABASE_URL=<empty database> scripts/check-restore.sh`

## Emails are not arriving

1. `SELECT "lastError", count(*), max("createdAt") FROM email_outbox WHERE "sentAt" IS NULL GROUP BY 1;`
2. Fix the mail service or `SMTP_URL`. Waiting messages are then sent on their own, with growing pauses between tries.
3. Messages with `failedAt` set have been given up and their text erased. People can ask for a new confirmation or password link themselves.

## Someone cannot get in

- No confirmation email: they can ask for a new one on the sign-in page.
- Suspended or restricted: the reason is in Admin, Users.
- An administrator left: remove their powers in Admin, Users, then suspend the account.
