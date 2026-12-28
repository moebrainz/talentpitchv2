# unboxtalent v2

A talent discovery platform for African athletes and verified scouts. Football comes first, with basketball on the same foundation. Athletes build a career profile, administrators check it, and verified scouts can search, shortlist, compare and ask for contact. Athletes under 18 are protected by guardian consent throughout.

The product brief is in [docs/PRD.md](docs/PRD.md).

To put it online for testing, follow [docs/VERCEL.md](docs/VERCEL.md).

## Run it on your computer

You need Node 22 or newer, pnpm 10 (`corepack enable`) and Docker.

```sh
pnpm install
docker compose up -d                      # database, and a mailbox at http://localhost:8025
pnpm setup:env                            # creates both .env files, with random secrets
pnpm build
pnpm db:deploy
pnpm db:seed:demo                         # prints the password of the sample accounts
pnpm dev
```

- Site: http://localhost:3000
- API documentation: http://localhost:4000/api/docs (never available in production)
- Sample accounts, all with the password that `pnpm db:seed:demo` printed: `admin@example.com`, `scout@example.com`, `player@example.com`, `guardian@example.com`

To choose that password yourself, set `DEMO_PASSWORD` first: `$env:DEMO_PASSWORD = "choose-a-password"` in PowerShell, or `export DEMO_PASSWORD=choose-a-password` elsewhere.

To receive emails in the local mailbox, set `SMTP_URL=smtp://localhost:1025`. For an empty start instead of samples, run `pnpm db:seed`, sign up on the site, confirm the email, and run `pnpm admin:create you@example.com`.

## Layout

| Folder            | What it holds                                               |
| ----------------- | ----------------------------------------------------------- |
| `apps/web`        | Next.js site                                                |
| `apps/api`        | NestJS API, database schema and migrations, background jobs |
| `packages/shared` | Validation rules, limits and response types used by both    |
| `docker`          | Images for the API and the site                             |
| `deploy`          | What runs on a staging or production server                 |
| `scripts`         | Backup, restore and checks after deployment                 |

## Checks

```sh
pnpm format:check && pnpm lint && pnpm typecheck
pnpm test        # unit, component and API tests; uses the database unboxtalent_test
pnpm test:e2e    # browser tests; run pnpm build first; uses the database unboxtalent_e2e
```

`pnpm check` runs everything GitHub's automatic checks run, in the same order, and stops at the first failure. Start Docker first, and stop `pnpm dev`, because the browser tests use the same ports.

The first browser run needs `pnpm --filter @unboxtalent/web exec playwright install chromium`.

## More

- [Architecture](docs/ARCHITECTURE.md)
- [Permissions and safeguarding rules](docs/PERMISSIONS.md)
- [Test site on Vercel](docs/VERCEL.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Runbooks](docs/RUNBOOKS.md)
- [Release review: findings and open decisions](docs/RELEASE_REVIEW.md)
