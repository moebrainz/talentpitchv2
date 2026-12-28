# Test site on Vercel

This puts the site, the API and the database online for testing, on one address, without an email or file storage account. It is not a set-up for real people: see [what test mode changes](#what-test-mode-changes).

## Set it up

1. In Vercel choose **Add New**, then **Project**, and import this repository.
2. Leave **Root Directory** at the top of the repository (`./`), not `apps/web` or `apps/api`, because `vercel.json` is there. If **Framework Preset** offers **Services**, choose it.
3. Under **Environment Variables**, add these. You can paste the whole block into the first field.

   ```
   TEST_MODE=true
   AUTH_SECRET=
   SIGNING_SECRET=
   CRON_SECRET=
   DEMO_PASSWORD=
   ```

   - The three secrets: a **different** random value for each. Run this once per secret: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`
   - `DEMO_PASSWORD`: at least 10 characters. It opens the sample administrator account on a public address, so choose one that nobody could guess.

4. Choose **Deploy**. This first attempt stops with "DATABASE_URL is missing", which is expected.
5. In the project, open **Storage**, create a **Neon** Postgres database and connect it to this project. Leave the connection name (prefix) empty, so that the settings are called `DATABASE_URL` and `DATABASE_URL_UNPOOLED`. Pick the region closest to where the functions run, which is Washington, D.C. (`iad1`) unless you changed it.
6. Open **Deployments**, then the menu beside the failed one, and choose **Redeploy**. The build creates the tables, the sports and countries lists, and the sample people.

`WEB_URL`, `SITE_URL`, `API_URL`, `STORAGE_DRIVER` and `NODE_ENV` do not need to be set. If you copied them from a `.env` file, remove them.

## Try it

Sign in with your `DEMO_PASSWORD` as `admin@example.com`, `scout@example.com`, `player@example.com` or `guardian@example.com`. New accounts work as soon as they are created.

To check that the API and database answer, open `/api/v1/health/ready` on your site. It should say `{"status":"ok"}`.

To follow an under-age player: sign up as an athlete with a birth date that makes them under 18, and invite a guardian. Then, as the administrator, open **Test mailbox** and copy the invitation link into a private window. Sign up there as the guardian, with the invited email address.

## What test mode changes

`TEST_MODE=true` is what makes it possible to test without email. It also removes protections, so never put real players, guardians or documents on a site that uses it.

- Anyone can open an account with any email address, without showing that it is theirs. A guardian's consent therefore proves nothing.
- Super administrators can read every message, including password reset and invitation links.
- A sample administrator exists.
- Every page says that it is a test site, and search engines are asked to stay away.

## Limits on Vercel

- Uploads can be at most 4 MB, because [Vercel refuses larger requests](https://vercel.com/docs/functions/limitations). Photos are made smaller in the browser first.
- Uploaded files are kept in the database. That is fine for a test, but it uses up a small database quickly.
- Contact requests and scout verifications are marked as expired once a day, because [the free plan runs scheduled jobs daily](https://vercel.com/docs/cron-jobs/usage-and-pricing).
- Rate limits are counted per running copy of the API, so they are looser than on one server.
- [Vercel Services](https://vercel.com/docs/services), which runs the site and the API together, is in beta.

Every deployment, previews included, applies database migrations to the database it is connected to.

## If it does not work

| What you see                              | What to do                                                                                                     |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| "DATABASE_URL is missing" in the build    | Do step 5, then redeploy                                                                                       |
| "Invalid environment configuration"       | The lines below it name each setting to fix, then redeploy                                                     |
| "did not start" at the end of the build   | The lines above it name the reason. The site that was live before stays up                                     |
| Every page is a 404                       | Under Settings, check that **Root Directory** is empty and **Framework Preset** is **Services**, then redeploy |
| Pages open, but nothing loads or signs in | Open `/api/v1/health/ready`, then read the error in the project's **Logs**                                     |

## Moving to your own server

Start with a new, empty database, because accounts from the test site were never confirmed. Leave `TEST_MODE` out, set up SMTP and S3-compatible storage, and follow [DEPLOYMENT.md](DEPLOYMENT.md). The background jobs then run by themselves again.
