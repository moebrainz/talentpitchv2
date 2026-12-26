# Release review

Date: 26 December 2026. This was a review by the builder, helped by automated tests. Passing tests do not prove that the application is secure or that its safeguarding is sufficient. The specialist reviews below are needed before real athletes sign up.

## Not ready for the public until

1. A safeguarding specialist has reviewed the rules for under-18s, the reporting process and who answers reports.
2. A lawyer has reviewed privacy, terms, consent ages and data transfers for each launch country. The texts on the site are drafts, and say so where a decision is open.
3. An independent penetration test has been done and its findings fixed.
4. Findings 1 to 3 below are closed.
5. The on-call person, the safeguarding lead and the support mailboxes in the runbooks exist.

## Findings

### High

**1. Administrators sign in with a password only.** One stolen password opens identity documents.
_See it:_ sign in as an administrator; no second step is asked for.
_Fix:_ turn on Better Auth's two-factor plugin and require it for every administrator power. Until then, limit `/admin` and `/api/v1/admin` to a VPN or known addresses in the proxy.

**2. Uploaded documents are not scanned for viruses.** Type, size and content are checked and photos are rebuilt, but a harmful PDF could reach a reviewer.
_See it:_ upload a PDF with a script inside as evidence; the reviewer can open it.
_Fix:_ scan on upload and hold the file until it is clean. Until then, reviewers should open documents in the browser, not in a desktop program.

### Medium

**3. Identity documents are kept until the account is erased.** Nothing removes them once a decision is made.
_Fix:_ decide a period, then add it to the hourly job.

**4. Rate limits are counted per API process.** With several instances the real limits multiply.
_Fix:_ move the counters to Redis before running more than one instance.

**5. Guardians are identified by email only.** An athlete could invite an address they control themselves.
_See it:_ sign up as a 15-year-old, invite a second address of your own and accept.
_Fix:_ have reviewers compare the guardian with identity evidence before publishing, and decide with the safeguarding specialist whether guardians must be verified.

**6. A birth date is the athlete's own word until identity is checked.** A minor can claim to be an adult.
_Fix:_ reviewers should ask for identity evidence when a date is in doubt. Decide whether every athlete needs an identity check before contact is possible.

### Low

**7. No load test has been run.** Search and lists are paged and indexed, but were only tried with sample data.

**8. Old database copies hold erased accounts until they expire.** Set a short retention, as the deployment guide says.

**9. Only Chromium was tested.** Try Safari on an iPhone and a low-cost Android phone.

## What was tested

| Area                                                                            | How                                                    |
| ------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Registration, email confirmation, password reset, sessions                      | API and browser tests                                  |
| Athlete profile, history, statistics, media, verification and publishing        | API and browser tests                                  |
| Football and basketball kept apart                                              | API and browser tests                                  |
| Scout verification, discovery, filters, pages, shortlists, comparison, contact  | API and browser tests                                  |
| Under-18 rules and guardian consent                                             | API and browser tests                                  |
| Administrator powers, decisions, audit log                                      | API and browser tests                                  |
| Reaching another person's data by changing an address                           | API tests for athletes, evidence, shortlists and notes |
| Cross-site requests, forged client addresses, rate limits                       | API tests, and by hand against the production images   |
| File type, size and hidden data                                                 | API tests                                              |
| Accessibility (axe), sideways scrolling and browser errors on phone and desktop | Browser tests                                          |
| Security headers and closed API documentation                                   | `scripts/smoke.sh` against the production images       |
| Deployment, waiting migration, failed version put back                          | By hand with the production images                     |
| Backup, restore, damaged file, non-empty target                                 | `scripts/check-restore.sh` and by hand                 |
| File storage                                                                    | Against a simulated S3 service, not a real provider    |
| Known vulnerabilities in packages                                               | `pnpm audit`: none on the review date                  |

Not tested: a real server, a real email provider, a real storage provider, and the GitHub workflows, which were only checked for errors because there was no repository yet.

## Decisions that are still open

The current values are placeholders. Most can be changed in Admin, Settings without a release.

| Decision                                                      | Current value                                                                    |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Launch countries                                              | None chosen. The country list covers Africa                                      |
| Youngest age to join                                          | 13                                                                               |
| Age at which guardian consent ends                            | 18                                                                               |
| How long a scout's verification lasts                         | 12 months                                                                        |
| How long a contact request stays open                         | 21 days                                                                          |
| Wait before an account is erased                              | 30 days                                                                          |
| Which documents count as evidence, and how long they are kept | Reviewer's judgement; kept until the account is erased                           |
| Which competitions and seasons to list                        | A short starter list                                                             |
| Men's and women's football                                    | Not separated. Adding a category affects search and competitions                 |
| Brand: logo, colours and photography                          | A plain wordmark, drawings and initials. Use photos only with written permission |
| Hosting, email and storage providers                          | None chosen                                                                      |
