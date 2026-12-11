# Authentication and authorization plan

**Status: draft 3, 2026-12-10.** Sections 1–5 record what was decided and the design that follows. Sections 6–10 are the plan: implementation, how to hook into auth, testing, deployment and operations. Section 11 lists the questions still open; each has a recommended answer, and the plan is written as if every recommendation stands. The SQL in Appendix A was run against the local database (see 4.8 for what that did and did not cover). TypeScript, YAML and TOML snippets are sketches and have not been run.

## 1. Scope

### Who uses the system

Every login is an account, and every account can use the product as a customer. Some accounts also hold a staff role. People who hold one are called employees or staff below.

| Role             | Where it is held                | What it allows                                                                                                              |
| ---------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Admin            | On the account, as a staff role | Invite employees; change an employee's role; deactivate and archive employees; everything customer service can do           |
| Customer service | On the account, as a staff role | Send a customer a password reset; suspend and reactivate customer accounts; change a campaign's owner                       |
| DM               | Within one campaign             | Manage the campaign and everything in it, including characters; invite players; assign each character to at most one player |
| Player           | Within one campaign             | Read the campaign; edit the characters assigned to them                                                                     |

A campaign has one or more DMs, and exactly one of them is its owner. Any account can also keep characters that belong to no campaign, clone a character, and ask to attach a character to a campaign, where a DM approves it.

Supabase Auth is the authentication backend.

### Phases

| Phase | Delivers                                                                                                                                                                                                                                                                                                                                                           |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0     | Groundwork: rewrite the draft specs to this model; switch on auth, captured email and Edge Functions in the local stack; add database tests to CI; run the experiments listed in 4.8                                                                                                                                                                               |
| **1** | **Accounts and the staff console. Sign-up, sign-in, sign-out and password reset; the account model, staff roles and second factor; row-level security that requires an active account; the console (employees: invite, change role, deactivate, archive; customers: send reset, suspend, reactivate); the audit log; local mode; the first production deployment** |
| 2     | Shared campaigns: members, one owner and further DMs; each campaign restricted to its members; inviting players; assigning characters; changing the owner, by the owner or by an employee; public sign-up opens                                                                                                                                                    |
| 3     | Membership changes: players leave or are removed; a DM promotes a member to DM                                                                                                                                                                                                                                                                                     |
| 4     | Characters without a campaign; clones that record their source; attaching a character to a campaign with DM approval                                                                                                                                                                                                                                               |

Phase 1 is this document's build scope. Phases 0 and 2–4 are a proposed ordering of the work around it. Later phases appear here only where a decision about them changes what Phase 1 should build.

## 2. Where the code stands today

- **No login exists and the database is open.** `supabase/config.toml` has `[auth] enabled = false`. Row-level security is switched on for all seven tables, but every policy is `USING (true)` and the `anon` role holds full read and write grants (`supabase/migrations/00001_initial_schema.sql`). Anyone holding the public key can read and change every row. `docs/security-review-2026-06-01.md` rates this critical (finding C1) and sets out the order of repair that this plan follows.
- **Nothing records who owns anything.** No table has an owner or member column. `characters.campaign_id` is required, and `characters.player_name` is free text.
- **Portrait storage is open too.** The `character-portraits` bucket is public, and anyone can upload, replace or delete an image (`20260606000000_add_portrait_storage.sql`).
- **The app has no server side.** It is a static React app that calls Supabase directly; 14 modules import the client (8 hooks, 6 pages). Edge Functions, the local mail catcher and Realtime are all disabled in `config.toml`.
- **There is no production environment and no production data.** The repository has no hosting configuration, CI only runs checks (`.github/workflows/ci.yml`), and the only campaign anywhere is the one in the seed file. The README describes a local, single-DM tool with no login.
- **Tests cannot see the database's rules.** Unit tests mock the Supabase client (`src/test/mocks/`), and the BDD suite uses an in-memory stand-in (`features/steps/support/stateful-supabase.ts`). Neither models login, permissions or row-level security, and CI never starts a real database.
- **Specs for login already exist and are out of date.** Eleven `@draft` feature files (66 scenarios) under `features/auth`, `features/admin` and `features/collaboration` record decisions made in May 2026 (PR #172). Section 5 lists where they differ from this plan.
- **A character can already be cloned.** `useCharacterMutations().clone` in `src/hooks/useCharacters.ts` copies a character, its build levels and its items into the same campaign. It does not record where the copy came from.
- **Smaller things the plan has to fix.** `site_url` in `config.toml` points at port 3000 while the dev server runs on 5173. The local mail catcher's default port, 54324, falls in the range Windows reserves under WSL2, the same problem that moved Studio to 54310. The UI calls the product "D&D Keeper" and the page title says "D&D Campaign Manager"; the name is now DnD Maintainer.

## 3. Decisions

Decided on 2026-12-10.

| Topic                | Decision                                                                                                                                                                                                                                                                                                                                                           |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Accounts             | One login can be both an employee and a customer. Every account is a customer, and a staff role is an addition to it                                                                                                                                                                                                                                               |
| DM and player        | Roles within a campaign, not kinds of account. No paid tiers are planned. _This one was not answered; the recommended default applies_                                                                                                                                                                                                                             |
| Campaign ownership   | A campaign has one or more DMs, and exactly one of them is the owner. The owner or an employee can change who the owner is. The account that created the campaign is recorded and never changes. A ticketing system for requesting a transfer is out of scope                                                                                                      |
| Characters           | An account may keep characters that belong to no campaign. A character belongs to zero or one campaign. Cloning produces a separate character, which can stay without a campaign or be attached to the same campaign or a different one. A clone records the id of its source character. If the source is deleted, that reference is cleared and the clone remains |
| Campaigns in Phase 1 | Phase 1 does not restrict campaigns by owner. Nothing is in production, so there is nothing to protect yet. The consequence is in N3                                                                                                                                                                                                                               |
| Existing data        | None. Only seed data exists, so nothing is migrated                                                                                                                                                                                                                                                                                                                |
| Speed of enforcement | A suspension, deactivation or demotion applies to the next request                                                                                                                                                                                                                                                                                                 |
| Second factor        | Required for employees                                                                                                                                                                                                                                                                                                                                             |
| Privileged code      | Supabase Edge Functions. The options considered are in 4.4                                                                                                                                                                                                                                                                                                         |
| Local mode           | A local checkout works without a sign-in screen, alongside the hosted service. Design in 4.5 (N2)                                                                                                                                                                                                                                                                  |
| Hosting              | Netlify for the app, with Netlify's own builds switched off: GitHub builds the app and publishes it. Supabase on the Free plan. No staging environment. Production at `https://dnd.rovani.net`                                                                                                                                                                     |
| Email                | Sent through Resend                                                                                                                                                                                                                                                                                                                                                |
| Deploying            | One GitHub Actions workflow, started only by hand, runs the database migrations, pushes settings, deploys the Edge Function, then builds the app and publishes it with the Netlify CLI. Nothing deploys automatically                                                                                                                                              |
| Product name         | DnD Maintainer                                                                                                                                                                                                                                                                                                                                                     |
| Support contact      | `support@rovani.net`                                                                                                                                                                                                                                                                                                                                               |

## 4. Design

### 4.1 Accounts and roles

Three new tables.

- **`accounts`**: one row per login, created by a trigger when Supabase creates the user. It holds the display name, a copy of the email address (so that staff can search), the status (`active` or `suspended`), and `sessions_valid_after`, a timestamp before which no sign-in counts any more.
- **`staff_members`**: one row per account that holds or has held a staff role. It holds the role (`admin` or `customer_service`) and its status (`invited`, `active`, `deactivated` or `archived`).
- **`audit_log`**: one row per staff action: who acted, what they did, on whom, the values before and after, the reason, the time and the caller's IP address. Rows are never updated or deleted.

The two statuses are independent. An account's status says whether the login works at all. A staff role's status says whether the staff powers work.

Permissions are a fixed role-to-permission table in SQL, `role_permissions`. For Phase 1 there are twelve: `customers.read`, `customers.send_password_reset`, `customers.resend_confirmation`, `customers.suspend`, `customers.sign_out_everywhere`, `staff.read`, `staff.invite`, `staff.change_role`, `staff.deactivate`, `staff.archive`, `staff.reset_second_factor` and `audit.read`. Customer service holds the `customers.*` ones and admins hold all of them. The app does not keep its own copy of the table: it asks the database what the caller may do (`my_access()`, 4.2) and renders from the answer.

Statuses, roles and permission names are Postgres enums (`account_status`, `staff_role`, `staff_status`, `staff_permission`). `supabase gen types` turns each into a TypeScript union, so the app's `Permission` type comes from the generated file and cannot drift from SQL. CI fails when the committed `src/types/supabase.ts` differs from what the migrations generate.

### 4.2 Enforcement

Row-level security stays the only real boundary. The app talks to the database directly, so anything the app merely hides can still be requested by a person with browser tools.

Supabase identifies each caller with a short-lived token that it reissues about once an hour. Supabase's documented pattern for roles stores the role inside that token, which means a role change waits for the next reissue. Changes here must apply at once, so the policies read the tables instead, through two helper functions:

- `private.account_is_active()` is true when the caller's account is active and the token was issued at or after the account's `sessions_valid_after`. Every policy on every table includes it.
- `private.has_permission(name)` is true when, in addition, the caller holds an active staff role that grants the permission and the session passed the second factor within the last 12 hours.

The helpers live in a `private` schema that the API does not expose. They run with definer rights, set an empty `search_path`, and are called as `(select private.has_permission('…'))` so that Postgres evaluates them once per statement.

A second piece closes the gap at the auth server. A Postgres function is registered as Supabase's Custom Access Token hook, which runs every time a token is issued, including the hourly reissue. It refuses to issue one when the account is suspended (`account_suspended`), when the session began before `sessions_valid_after` (`session_revoked`), or when the user has no account row (`account_missing`).

A cut-off is always set to the start of the next whole second, because a token's issue time is in whole seconds. Suspending also sets the cut-off, so a session from before a suspension never comes back to life when the suspension is lifted. The cost is a one-second window in which a fresh sign-in is refused and has to be repeated.

The app needs to tell a person why their session stopped. `public.my_access()` returns the caller's account, the state of the session (`ok`, `suspended` or `revoked`), their staff role, their permissions, and whether the second factor is fresh. It keeps answering for a suspended or cut-off account while the token in hand is still valid. The app calls it at start-up, when the window regains focus, and after any request the database refuses.

Together the pieces give:

| Action                      | What it changes                 | Effect                                                                         |
| --------------------------- | ------------------------------- | ------------------------------------------------------------------------------ |
| Suspend                     | `accounts.status`               | Policies reject the next request. No new token is issued, so sign-in fails too |
| Sign out of all devices     | `accounts.sessions_valid_after` | Every existing token is rejected at once. Signing in again works               |
| Deactivate, archive, demote | The `staff_members` row         | The permission check fails on the next request. The login itself keeps working |

Supabase's own "ban" call is not used. It blocks sign-in but leaves issued tokens working until they expire, and it needs the secret key.

Phase 1 policies:

- **The seven existing tables and the portrait bucket.** The `anon` role loses all access. Any active account can read and write, because Phase 1 does not restrict campaigns by owner.
- **`accounts`.** An account reads its own row. Staff with `customers.read` read customer rows.
- **`staff_members` and `audit_log`.** Read by permission. Nothing writes to them except the staff-action functions in 4.4.

### 4.3 Sign-in, the second factor and sessions

- **Method.** Email and password, with the email confirmed before the first sign-in.
- **Emailed links.** Confirmation, recovery and invite links open a page in the app that asks for a button press before the one-time code is spent. Mail scanners that open links automatically then cannot use a link up.
- **Failed sign-in.** A wrong email or password gives one generic message. A correct password on a suspended account reaches the hook, which refuses with a specific reason, so the app can say that the account is suspended and show the support address.
- **Second factor.** Supabase supports authenticator apps (TOTP) on every plan. An employee enrols one when accepting their invite. Opening the staff console asks for a code unless the session passed one in the last 12 hours. Using the campaign side of the same login never asks. The database enforces this from two fields in the token: the assurance level, and the time of the last code.
- **A lost authenticator.** Supabase has no recovery codes. Employees are prompted to enrol a second authenticator as a spare. Failing that, an admin resets the factor. The last admin uses the Supabase dashboard.
- **Session length.** A sign-in lasts until sign-out. Supabase's session time limits need the Pro plan and are not used.

### 4.4 Staff actions and privileged code

Each staff action is one database function, called with the employee's own token. It checks the permission, enforces the rules, changes the state and writes the audit entry in a single transaction.

One rule is shared by several actions: at least one admin must remain whose staff role and account are both active. Demote, deactivate, archive and suspend all check it under a lock, so that two simultaneous actions cannot both pass.

A function reports a refusal by raising one of a fixed set of keys, which the app maps to translated messages: `not_permitted`, `second_factor_required`, `not_found`, `reason_required`, `invalid_transition`, `self_action_forbidden`, `last_admin`, `invite_expired`, `already_bootstrapped`. Customer service gets `not_found` for an account that holds a staff role (N5).

Under this design only three things need Supabase's secret key or another secret:

1. Creating the account for an invited address that has none.
2. Removing an employee's second factor.
3. Sending email to someone other than the caller: invite notices, suspension notices, and a password reset sent by staff.

That code has to run somewhere trusted. The options:

| Option                                          | In favour                                                                                                                                       | Against                                                                                                                                                        |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Supabase Edge Functions                         | Same CLI and local stack as the database, so `npm run start` still starts everything. Works in local mode. The secret key never leaves Supabase | TypeScript on Deno: a second runtime, with its own lint and test setup, for a small amount of code                                                             |
| Netlify Functions                               | Node, so the same toolchain and test runner as the app. Same origin as the site, so no cross-origin setup. Deploys with the site                | The secret key is stored on a second platform. Local development needs the Netlify CLI running beside Supabase, and local mode then depends on Netlify tooling |
| Database only (`pg_net`, with the key in Vault) | No new runtime                                                                                                                                  | The secret key sits in the database. Outgoing calls are asynchronous, so a function cannot see whether its call worked. Hard to test                           |

**Recommended: Supabase Edge Functions**, as a single function, `staff-actions`. It verifies the caller's token, calls the database function for the action (which authorises and records it), and then performs the step that needs a secret. If that last step fails, the database is already in the right state, the function answers "recorded, but the follow-up failed", and the employee retries the follow-up.

The console sends every staff write through `staff-actions`, including the ones that need no secret, so that there is one calling convention and one place that sends notices. The database functions remain the authority: an employee who calls one directly gets the same checks and the same audit entry, and only misses the email. Notices to the affected person are best effort. The invite is the one email with its own resend action, because the invitation is useless without it.

The function sends notices through Resend's HTTP API, because Edge Functions cannot open the usual SMTP ports. Locally it posts to the mail catcher instead (experiment 6 in 4.8).

### 4.5 Local mode

The aim: someone who clones the repository and runs `npm run start` uses the app without ever seeing a sign-in screen, while the hosted service requires sign-in. Both run the same code and the same database rules.

1. **A seeded account.** `supabase/seed.sql` creates one account, `local@dnd.test`, with a fixed password. It is an admin, it is exempt from the second factor, and it owns the demo campaign. The seed file is applied only to local databases; a production push includes seeds only when given `--include-seed`, which the deployment never passes.
2. **Automatic sign-in.** At startup the app signs in as that account when two things are both true: `VITE_LOCAL_AUTO_SIGN_IN=true` is set in `.env.local`, and the Supabase URL is a loopback address.
3. **Absent from production.** The code that signs in automatically is compiled only into development builds. The bundle published to Netlify does not contain it, whatever the settings.
4. **No second set of rules.** After the automatic sign-in there is a real token and the ordinary policies apply. Local mode changes who types the password and nothing else.

The exemption from the second factor is a column on the staff row that no function and no policy can set. Only the seed sets it, and a database test asserts that nothing else can.

To work on the sign-in screens, set the flag to `false`. The seed also creates a customer-service account and two plain customer accounts, so every role can be tried, and their emails arrive in the local mail catcher (Mailpit, moved to port 54311). Signing out locally shows the ordinary sign-in screen, with a button that returns to the local account.

Local mode assumes the machine is yours alone. Someone hosting a copy for a group turns the flag off and creates real accounts.

### 4.6 Campaigns and characters

Phase 1 adds two columns to `campaigns`: `created_by` and `owner_id`. Both are filled automatically with the account that creates the campaign, and `created_by` cannot be changed afterwards. Phase 1 records them without restricting anything by them, so Phase 2 has nothing to backfill.

Phase 2 adds `campaign_members` (campaign, account, role `dm` or `player`). The owner must be one of the campaign's DMs. The policies on the seven tables then change from "any active account" to "a member of this campaign".

Characters change in Phase 4: an owner column, `campaign_id` made optional, `cloned_from_character_id` with `ON DELETE SET NULL`, and an attachment request that a DM approves. Recording the source of a clone depends on nothing else and can ship at any time.

### 4.7 Environments

|                | Local                                          | Production                                           |
| -------------- | ---------------------------------------------- | ---------------------------------------------------- |
| App            | Vite dev server, `http://localhost:5173`       | Netlify, `https://dnd.rovani.net`                    |
| Supabase       | The local stack                                | A hosted project on the Free plan                    |
| Email          | Captured by the local mail catcher, never sent | Sent by Resend, configured as Supabase's SMTP server |
| Sign-in        | Automatic, as the seeded account               | Required                                             |
| Public sign-up | On                                             | Off until Phase 2 (N3)                               |
| Second factor  | The seeded account is exempt                   | Required for employees                               |
| Settings       | `supabase/config.toml`                         | The same file, pushed with `supabase config push`    |

With no staging environment, a fresh local database is the rehearsal: CI rebuilds it from every migration and runs the database tests before anything is pushed to production.

### 4.8 Supabase behaviour this design relies on

Checked against the Supabase documentation on 2026-12-10.

| Behaviour                                                                                                                                                                 | Consequence here                                                  | Source                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Inviting a user is an admin call that needs the secret key and a trusted server. Invite links do not support the PKCE flow                                                | The privileged function in 4.4; the confirm page in 4.3           | [Inviting users](https://supabase.com/docs/guides/auth/users#inviting-users)                                                                                          |
| One setting gives the lifetime of every emailed link: confirmation, recovery, email change and invite. The default is one hour, and more than 24 hours is advised against | N7                                                                | [Email OTP expiration](https://supabase.com/docs/guides/auth/auth-email-passwordless)                                                                                 |
| A ban blocks sign-in but does not end existing sessions. A token from a revoked session stays valid until it expires                                                      | Blocks are enforced in the database (4.2)                         | [Removing access](https://supabase.com/docs/guides/auth/managing-user-data#removing-account-access), [Signing out](https://supabase.com/docs/guides/auth/signout)     |
| The Custom Access Token hook runs before every token is issued, including a refresh, and can return an error to refuse. It is available on the Free plan                  | The hook in 4.2                                                   | [Custom Access Token hook](https://supabase.com/docs/guides/auth/auth-hooks/custom-access-token-hook)                                                                 |
| A token carries `aal` (assurance level) and `amr` (each sign-in method with a timestamp)                                                                                  | The 12-hour second-factor check                                   | [JWT claims](https://supabase.com/docs/guides/auth/jwt-fields)                                                                                                        |
| Authenticator-app factors are free on every plan. There are no recovery codes. An admin call can list and delete a user's factors                                         | 4.3                                                               | [Multi-factor authentication](https://supabase.com/docs/guides/auth/auth-mfa/totp)                                                                                    |
| Session time limits and one-session-per-user need the Pro plan                                                                                                            | Not used                                                          | [Sessions](https://supabase.com/docs/guides/auth/sessions)                                                                                                            |
| The built-in mailer delivers only to the project's own team and sends two emails an hour. Custom SMTP works on the Free plan and starts at 30 an hour                     | Resend                                                            | [Custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)                                                                                                        |
| Signing up with a registered address returns a look-alike success response. A reset for an unknown address returns without error and sends nothing                        | B1.4                                                              | [signUp](https://supabase.com/docs/reference/javascript/auth-signup), [Passwords](https://supabase.com/docs/guides/auth/passwords#resetting-a-password)               |
| The leaked-password check needs the Pro plan. A setting can require the current password before a change                                                                  | B1.3 and B1.7                                                     | [Password security](https://supabase.com/docs/guides/auth/password-security)                                                                                          |
| The Free plan keeps auth logs for 24 hours                                                                                                                                | The app keeps its own audit log                                   | [Auth audit logs](https://supabase.com/docs/guides/auth/audit-logs)                                                                                                   |
| A Free project is paused after about a week of low activity and has no automatic backups                                                                                  | N9                                                                | [Project pausing](https://supabase.com/docs/guides/platform/free-project-pausing), [Backups](https://supabase.com/docs/guides/platform/backups)                       |
| New tables need explicit grants as well as policies                                                                                                                       | Every migration grants access explicitly, as the existing ones do | [Securing your API](https://supabase.com/docs/guides/api/securing-your-api)                                                                                           |
| In CLI version 3, database commands act on the local stack unless given `--remote`. Auth settings and email templates are pushed from `config.toml`                       | The deployment steps                                              | [CLI v3](https://supabase.com/docs/guides/local-development/cli/migrating-to-v3), [Config as code](https://supabase.com/docs/guides/local-development/config-as-code) |
| Policies are tested with pgTAP through `supabase test db`                                                                                                                 | The database test layer                                           | [Testing policies](https://supabase.com/docs/guides/database/postgres/testing-row-level-security)                                                                     |

Checked on the local stack on 2026-12-10 (CLI 3.5.0, Postgres 17.12):

- The SQL in Appendix A applies cleanly as the `postgres` role, which is the role migrations run as, and passes 41 pgTAP assertions covering the helpers, the policies, the ownership trigger, suspension, sign-out-everywhere, the last-admin rule and the hook. The run was one transaction, rolled back. Because the local auth service is switched off today, `auth.jwt()` and `auth.sessions` were stand-ins. Nothing has been run against a live auth service.
- Locally, `postgres` is not a superuser, and new tables and functions in `public` are granted to `anon`, `authenticated` and `service_role` automatically. Hosted projects may differ. So the first migration removes those default grants, and every migration grants what it needs explicitly.
- Postgres refuses to use a new enum value in the transaction that adds it. A new permission therefore takes two migration files.
- With auth switched off, the `auth` schema lacks `auth.jwt()`, `auth.sessions`, `auth.identities` and the MFA tables. Database tests need the auth service running, in CI as well.
- `supabase config validate` accepts the settings listed in P0.1, P1.2, P1.6 and P1.15, including the `[remotes.production]` block, and rejects unknown keys.

Seven points the documentation does not settle. Phase 0 settles each with a short experiment against the local stack and records the result here (P0.2):

| #   | Question                                                                                        | What it decides                                                         | If the answer is no                                                                      |
| --- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 1   | What does the app receive when the hook refuses a token, at sign-in and at a reissue?           | The error mapping in P1.3. Expected: status 403 with the key as message | Sign-in shows a generic failure, then asks `my_access()` with the last valid token       |
| 2   | Does entering a second-factor code again update the newest `totp` time in the token?            | The 12-hour check                                                       | The console asks the employee to sign in again after 12 hours                            |
| 3   | Does an invitation create an account while `[auth] enable_signup = false`?                      | N3                                                                      | Sign-up stays enabled in Supabase and a Before User Created hook refuses uninvited ones  |
| 4   | Does the CAPTCHA apply to a password reset requested by the function?                           | Phase 2 only                                                            | The function passes a server-side bypass, or CAPTCHA is left off the reset endpoint      |
| 5   | Does the hook see the session row created by the same request?                                  | Nothing: the hook treats a missing row as a new session. Confirms which | No change                                                                                |
| 6   | Can the local function reach Mailpit's send API (`POST /api/v1/send`) on the stack's network?   | How notices are captured locally                                        | The function logs the notice locally and browser tests assert on the audit entry instead |
| 7   | Can an `auth.users` plus `auth.identities` row written by `seed.sql` sign in with its password? | Local mode's seed                                                       | A script creates the seeded accounts through the Admin API after each reset              |

## 5. What changes in the existing specs

"The old specs" means the eleven draft feature files from PR #172. Phase 0 rewrites them to match this table (P0.4).

| Topic                                   | Old specs                                       | This plan                                                                                              |
| --------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Global roles                            | Two: `admin` and `user`                         | Every account is a customer. Admin and customer service are staff roles added to an account            |
| Who creates accounts                    | Self-service only; admins never create accounts | Customers sign up. A staff role comes by invite, which also creates the account when there is none     |
| Account states                          | One: disabled, which can be re-enabled          | An account is active or suspended. A staff role is invited, active, deactivated or archived            |
| Who can lock an account or send a reset | Admins only                                     | Admins and customer service, for customer accounts                                                     |
| Campaign ownership                      | One owner, the creator                          | One or more DMs, one of them the owner. The owner can change. The creator is recorded permanently      |
| Characters and campaigns                | A character belongs to exactly one campaign     | Zero or one campaign                                                                                   |
| Cloning                                 | Not specified                                   | A clone is a separate character and records its source                                                 |
| Approval                                | None; the spec forbids adding an approval gate  | A DM approves attaching a character to a campaign. Edits by the assigned player still need no approval |
| A player's view                         | Characters only                                 | Read-only access to the campaign; needs a ruling per item (C1)                                         |
| Campaigns that predate login            | Assigned to the seeded admin                    | Does not apply: there are none                                                                         |
| The first admin                         | Seeded by migration or environment variable     | Seeded locally. In production, a one-time script (B2.7)                                                |

Decisions in the old specs that this plan keeps unless you say otherwise: there is always at least one active admin; locking an account never destroys its data; employees never see or set anyone's password; the email must be confirmed before the first sign-in; public forms never reveal whether an email address is registered (B1.4).

## 6. Implementation

### 6.1 Rules for every work package

A work package is one pull request. Packages are listed in the order they merge, and `main` works after each one.

- **Specs first.** The scenarios a package satisfies already exist, tagged `@future`, from P0.4. The package removes the tag from the ones it makes pass. It never edits a scenario to fit the code (`docs/bdd.md`).
- **Migrations.** One new file per package in `supabase/migrations/`, named `<UTC timestamp>_<name>.sql`. Never edit a migration that has merged. After any migration, run `npm run supabase:types` and commit the result.
- **Grants.** Every migration revokes and grants explicitly for each object it creates, and never relies on defaults. Functions set `search_path = ''` and schema-qualify every name.
- **Enums.** Adding an enum value and using it are two migration files (4.8).
- **Strings.** Every user-facing string is a translation key. Error keys from the database map to `errors.auth.<key>` in `common.json`.
- **Checks before merge.** `npm run typecheck`, `lint`, `format:check`, `test`, `test:bdd`, and from P0.3 `test:db`. From P1.14, `test:e2e` for packages that change a flow in 8.5.

Each package lists what it depends on, the open questions it rests on (section 11), the files it touches, its tests, and how to tell it is done. File names for new code are proposals; the package may adjust them.

### 6.2 Phase 0: groundwork

#### P0.1 Switch on auth, mail capture and Edge Functions locally

- **Rests on:** N7, B1.3.
- **Files:** `supabase/config.toml`, `package.json`, `README.md`, `SETUP.md`.
- **Work.** In `config.toml`:

  | Section           | Setting                            | From → to                           |
  | ----------------- | ---------------------------------- | ----------------------------------- |
  | `[local_smtp]`    | `enabled`, `port`                  | `false` → `true`; `54324` → `54311` |
  | `[auth]`          | `enabled`                          | `false` → `true`                    |
  | `[auth]`          | `site_url`                         | port 3000 → `http://localhost:5173` |
  | `[auth]`          | `additional_redirect_urls`         | → `["http://127.0.0.1:5173"]`       |
  | `[auth]`          | `minimum_password_length`          | `6` → `10`                          |
  | `[auth.email]`    | `enable_confirmations`             | `false` → `true`                    |
  | `[auth.email]`    | `require_current_password`         | add, `true`                         |
  | `[auth.email]`    | `otp_expiry`                       | `3600` → `86400`                    |
  | `[auth.mfa.totp]` | `enroll_enabled`, `verify_enabled` | `false` → `true`                    |
  | `[edge_runtime]`  | `enabled`                          | `false` → `true`                    |

  In `package.json`: drop the deprecated `--local` flag from the two `gen types` calls, and add `"test:db": "npx supabase test db"`.

- **Tests:** `npx supabase config validate` passes.
- **Done when:** `npm run start` brings up the stack with the auth service and Mailpit at `http://127.0.0.1:54311`, and the app still works exactly as before. Nothing in the app signs in yet, and `anon` still has access, so this package changes no behaviour.

#### P0.2 Run the seven experiments

- **Depends on:** P0.1.
- **Files:** this document, section 4.8. Throwaway scripts are not committed.
- **Work.** Run each experiment in the table in 4.8 and replace its row with the result. Experiments 1, 5 and 7 need a throwaway hook function and seed rows on a local database that is reset afterwards.
- **Done when:** each row states an observed result. If any result is the "no" case, the package that depends on it is amended in this document before it starts.

#### P0.3 Database test harness and CI job

- **Depends on:** P0.1. **Rests on:** D2.
- **Files:** `supabase/tests/000_helpers_test.sql`, `supabase/tests/001_baseline_test.sql`, `.github/workflows/ci.yml`.
- **Work.**
  - `000_helpers_test.sql` installs pgTAP and creates the `tests` schema from Appendix B, and commits it. Every other test file runs in a transaction that rolls back. This file must run first; confirm the runner's ordering, and if it is not alphabetical, paste the helpers at the top of each file instead.
  - `001_baseline_test.sql` asserts today's state (seven tables have row-level security on). P1.5 replaces it.
  - A new CI job, `database`, beside `checks`: install, `npx supabase start`, `npx supabase test db`, `npx supabase db lint`, then `npm run supabase:types` followed by `git diff --exit-code src/types/supabase.ts`.
- **Done when:** the job is green on a pull request, and a deliberately wrong assertion turns it red.

#### P0.4 Rewrite the specs

- **Rests on:** D1 and every Part B answer.
- **Files:** `features/auth/*.feature`, `features/admin/*.feature`, `features/collaboration/*.feature`, new `features/staff/*.feature`, new step files under `features/auth/steps/` and `features/staff/steps/`, `features/_BACKLOG.md`.
- **Work.**
  - Rewrite the three `auth` files to section 5 and Part B. Replace the three `admin` files with `features/staff/`: `manage-employees`, `invite-employee`, `employee-second-factor`, `manage-customers`, `customer-password-reset`, `audit-log`, `console-access`.
  - Every Phase 1 scenario gets step definitions with real assertions and the tag `@future`. The `collaboration` files are rewritten to Part C and stay `@draft`, since their phases are not being built.
  - Steps bind at the render-app seam and use the doubles from P0.5.
- **Done when:** `npm run test:bdd` is green and unchanged, and `npm run test:bdd:future` runs the new scenarios and they fail on assertions, not on missing steps.

#### P0.5 Auth-aware test doubles

- **Files:** `src/test/mocks/supabase-factory.ts`, `src/test/mocks/supabase.ts`, `src/test/hook-test-helpers.ts`, `features/steps/support/stateful-supabase.ts`, `features/steps/support/world.ts`, new `src/test/auth.ts`.
- **Work.** Add to the stateless mock: `auth` (`getSession`, `onAuthStateChange`, `signInWithPassword`, `signUp`, `signOut`, `resetPasswordForEmail`, `updateUser`, `verifyOtp`, and `mfa.enroll`, `challenge`, `verify`, `listFactors`, `getAuthenticatorAssuranceLevel`), `rpc` and `functions.invoke`, each a spy whose result the test sets (`mockAuthResult`, `mockRpcResult`, `mockFunctionResult`). `setupMockReset()` resets them. Add the same surface to the stateful double, with `this.db.signInAs(email)` and `this.db.setAccess({...})` on the world. `src/test/auth.ts` exports `renderWithAuth(ui, { access })` and builders for the `my_access()` payload (`customerAccess()`, `customerServiceAccess()`, `adminAccess()`).
- **Done when:** existing unit and BDD suites pass untouched, and the helpers have their own tests.

#### P0.6 Rename to DnD Maintainer

- **Rests on:** N10.
- **Files:** `index.html`, `src/locales/en/common.json` (the three sidebar strings), `README.md`, `CLAUDE.md`, any feature file that quotes the old name.
- **Done when:** no user-facing string says "D&D Keeper" or "D&D Campaign Manager".

### 6.3 Phase 1: accounts and the staff console

The order matters in one place: the app must be able to sign in (P1.3, P1.4) before the tables are locked (P1.5), or `main` stops working in between.

#### P1.1 Accounts, staff roles and permissions

- **Depends on:** P0.3. **Rests on:** B2.1, B2.3, B4.1.
- **Files:** one migration; `supabase/tests/010_accounts_test.sql`; `src/types/supabase.ts`.
- **Work.** The first block of Appendix A: remove the default grants, create the `private` schema, the four enums, `accounts`, `staff_members`, `role_permissions`, `audit_log`, the four helpers, the policies, the new-user and email-change triggers on `auth.users`, and `my_access()`.
- **Tests:** assertions 1–10 and 15–18 of the verified run (8.2), plus: `second_factor_exempt` cannot be set through the API; nothing but `select` is granted on `staff_members` and `audit_log`; `anon` has no privilege on any of it.
- **Done when:** a user created in Studio gets an `accounts` row, and the app is unaffected.

#### P1.2 Token hook and session cut-off

- **Depends on:** P1.1, experiments 1 and 5.
- **Files:** one migration; `supabase/config.toml` (`[auth.hook.custom_access_token]` with `enabled = true` and `uri = "pg-functions://postgres/public/custom_access_token_hook"`); `supabase/tests/020_token_hook_test.sql`.
- **Work.** The second block of Appendix A: the hook, its grants to `supabase_auth_admin`, the policy that lets the auth service read `accounts`, and `account_sign_out_everywhere()`.
- **Tests:** the hook refuses `account_suspended`, `session_revoked` and `account_missing` and passes a new sign-in; only `supabase_auth_admin` may execute it. The test role cannot become `supabase_auth_admin`, so call the hook as the owner and assert privileges with `has_function_privilege` and `has_table_privilege`.
- **Done when:** on the local stack a user can sign in through the API, and setting their account to `suspended` in Studio makes the next sign-in fail with the key. A broken hook blocks every sign-in, so this package also adds the recovery steps in 10.5 to its pull request description.

#### P1.3 Auth foundation in the app

- **Depends on:** P1.2, P0.5. **Rests on:** B1.1, B1.4, B5.2.
- **Files:** new `src/lib/auth/` (`AuthProvider.tsx`, `useAuth.ts`, `useAccess.ts`, `errors.ts`, `guards.tsx`), new `src/pages/auth/SignIn.tsx`, `src/App.tsx`, `src/main.tsx`, `src/lib/supabase.ts`, `src/lib/query-client.ts`, `src/components/Sidebar.tsx`, `src/locales/en/common.json`.
- **Work.**
  - `AuthProvider` holds the session from `supabase.auth.getSession()` and `onAuthStateChange`, and loads `my_access()` as the query `['access']`, refetched on focus. When the answer's `session` is not `ok`, it signs out locally and keeps the reason for the sign-in page to show. Signing out clears the query cache.
  - `guards.tsx` exports `RequireAuth`, `RequirePermission` and `RequireFreshSecondFactor`. `App.tsx` wraps every existing route in `RequireAuth` and adds `/sign-in`. A signed-out visitor is sent to `/sign-in` with the page they wanted kept as `?next=`, restricted to same-origin paths.
  - `errors.ts` maps Supabase auth errors, the hook's keys and the database keys in 4.4 to translation keys. An unknown error maps to a generic message and is logged.
  - `supabase.ts`: requests to `/functions/v1/` get a 30-second limit in place of 5.
  - `query-client.ts`: when a query or mutation fails with Postgres code `42501` or HTTP 401, refetch `['access']`.
  - The sidebar shows the display name and a sign-out button.
- **Tests:** unit tests for the provider, each guard and the error map; the `authentication.feature` sign-in and sign-out scenarios lose `@future`.
- **Done when:** with a user created in Studio you can sign in, reload and stay signed in, and sign out. The tables are still open at this point; that is expected.

#### P1.4 Local mode

- **Depends on:** P1.3, experiment 7. **Rests on:** N2.
- **Files:** `supabase/seed.sql`, new `src/lib/auth/local-sign-in.ts`, `src/lib/auth/AuthProvider.tsx`, `src/vite-env.d.ts`, `README.md`, `SETUP.md`, `.github/workflows/ci.yml`.
- **Work.**
  - The seed creates four accounts with fixed passwords: `local@dnd.test` (admin, `second_factor_exempt`), `service@dnd.test` (customer service, exempt), `dm@dnd.test` and `player@dnd.test`. It writes `auth.users` and `auth.identities` rows; token columns that the auth service reads as strings must be `''`, not null. The demo campaign is created with `created_by` and `owner_id` set to the local admin once P1.5 adds the columns.
  - `local-sign-in.ts` signs in as `local@dnd.test` when `import.meta.env.DEV` is true, `VITE_LOCAL_AUTO_SIGN_IN` is `"true"`, and the Supabase URL's host is `localhost` or `127.0.0.1`. The provider loads it with a dynamic import inside an `if (import.meta.env.DEV)` block, so the production build drops it.
  - The sign-in page, in development only, shows a "use the local account" button.
  - CI builds the app and fails if `dist/` contains the string `dnd.test`.
- **Tests:** unit tests for the three conditions; a pgTAP test that no function or policy can set `second_factor_exempt`.
- **Done when:** after `npm run supabase:reset` and `npm run dev`, the app opens on the campaign list with no sign-in screen, and with the flag off it opens on the sign-in page.

#### P1.5 Lock the existing tables and the portrait bucket

- **Depends on:** P1.4. **Rests on:** N3, C8.
- **Files:** one migration; `supabase/tests/030_existing_tables_test.sql` (replaces the baseline file); `supabase/seed.sql`; `src/types/supabase.ts`; `src/types/database.ts`.
- **Work.** The third block of Appendix A: drop the seven open policies, revoke from `anon`, add "active accounts" policies, revoke function execution from `anon`, replace the four portrait policies, add `created_by` and `owner_id` with the trigger that pins them. The bucket stays public for reading by URL (C8).
- **Tests:** assertions 3–4, 11–14, 23, 26–28 and 39–41 of the verified run, plus the same checks for the portrait bucket.
- **Done when:** a request with only the publishable key reads nothing, the app works when signed in, and `docs/security-review-2026-06-01.md` finding C1 can be marked fixed.

#### P1.6 Sign-up, confirmation and password reset

- **Depends on:** P1.3. **Rests on:** B1.2–B1.5, N7, N10, N12.
- **Files:** new `src/pages/auth/` (`SignUp.tsx`, `CheckEmail.tsx`, `Confirm.tsx`, `ForgotPassword.tsx`, `ResetPassword.tsx`), `src/App.tsx`, `supabase/templates/*.html` (eight files), `supabase/config.toml`, `src/lib/schemas/auth.ts`, `common.json`.
- **Work.**
  - Templates for confirmation, recovery, invite and email change link to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=<type>&next={{ .RedirectTo }}`. Four notification templates cover password changed, email changed, and second factor added and removed. Each names `support@rovani.net` in the body. `config.toml` gains the `[auth.email.template.*]` and `[auth.email.notification.*]` blocks.
  - `/auth/confirm` shows a button. Pressing it calls `verifyOtp({ token_hash, type })` and continues to the reset form, the invitation page or `next`. An expired or used link offers to send another.
  - Sign-up sends `display_name` as user metadata. Its success screen is the same whether or not the address was already registered.
  - Zod schemas validate email, password length and display name.
- **Tests:** unit tests per page; `sign-up.feature` and `password-reset.feature` lose `@future`; browser flows 1 and 2 (8.5) arrive with P1.14.
- **Done when:** locally, a sign-up followed by the link in Mailpit ends on the campaign list, and a reset link sets a new password.

#### P1.7 Account settings

- **Depends on:** P1.6. **Rests on:** B1.7, B1.8.
- **Files:** new `src/pages/account/AccountSettings.tsx`, `src/hooks/useAccount.ts`, `src/App.tsx`, `src/components/Sidebar.tsx`.
- **Work.** `/account`: change display name (an update on the caller's own `accounts` row), change password (`updateUser({ current_password, password })`), change email (confirmed at both addresses), and "sign out of all devices" (`account_sign_out_everywhere()`, then a local sign-out).
- **Tests:** hook tests with the shared helpers; unit tests for the page.
- **Done when:** each of the four works locally, and signing out everywhere ends a second browser's session on its next request.

#### P1.8 Second factor

- **Depends on:** P1.7, experiment 2. **Rests on:** N6, B2.6.
- **Files:** new `src/pages/account/SecondFactor.tsx`, `src/components/auth/SecondFactorPrompt.tsx`, `src/hooks/useSecondFactor.ts`, `src/lib/auth/guards.tsx`.
- **Work.** Enrol an authenticator (QR code and secret, then a code to confirm), list and remove factors, and prompt for a spare. `RequireFreshSecondFactor` shows the prompt when `my_access()` reports the factor is not fresh, then refreshes the session so the new token carries it. Removing the only factor is refused in the UI for an active employee.
- **Tests:** unit tests for enrol, verify and the guard; `employee-second-factor.feature`.
- **Done when:** a local account can enrol, and a guarded test route asks for a code and then opens.

#### P1.9 Staff action functions

- **Depends on:** P1.5. **Rests on:** N4, N5, B2.1, B2.4, B2.5, B3.1–B3.4, B4.2.
- **Files:** one migration; `supabase/tests/040_staff_customers_test.sql`, `050_staff_employees_test.sql`, `060_staff_reads_test.sql`.
- **Work.** One function per row, each following `staff_suspend_customer` in Appendix A: check permission, check rules, lock the row, change state, record the audit entry.

  | Function                                         | Permission                      | Rules beyond the permission                                                                            |
  | ------------------------------------------------ | ------------------------------- | ------------------------------------------------------------------------------------------------------ |
  | `staff_suspend_customer(id, reason)`             | `customers.suspend`             | Reason required; not yourself; admin floor when the target is staff                                    |
  | `staff_reactivate_customer(id, reason)`          | `customers.suspend`             | Target must be suspended                                                                               |
  | `staff_sign_out_customer(id, reason)`            | `customers.sign_out_everywhere` | Sets the cut-off                                                                                       |
  | `staff_send_customer_password_reset(id)`         | `customers.send_password_reset` | Records the request and returns the address; the function sends the email                              |
  | `staff_resend_customer_confirmation(id)`         | `customers.resend_confirmation` | Target must be unconfirmed                                                                             |
  | `staff_invite_employee(email, role)`             | `staff.invite`                  | Returns `account_required` when no account exists; otherwise creates the `invited` row. Safe to repeat |
  | `staff_resend_employee_invite(id)`               | `staff.invite`                  | Target must be `invited`; restarts the seven days                                                      |
  | `staff_revoke_employee_invite(id)`               | `staff.invite`                  | Target must be `invited`; moves it to `archived`                                                       |
  | `staff_change_employee_role(id, role, reason)`   | `staff.change_role`             | Reason required when demoting; admin floor; an admin may demote themselves while another remains       |
  | `staff_deactivate_employee(id, reason)`          | `staff.deactivate`              | Reason required; not yourself; admin floor                                                             |
  | `staff_reactivate_employee(id)`                  | `staff.deactivate`              | Target must be `deactivated`                                                                           |
  | `staff_archive_employee(id, reason)`             | `staff.archive`                 | Reason required; only from `deactivated`; not yourself                                                 |
  | `staff_reset_employee_second_factor(id, reason)` | `staff.reset_second_factor`     | Sets the cut-off; the function deletes the factors                                                     |
  | `staff_accept_invite()`                          | none; the caller's own row      | Row is `invited`, within seven days, and the second factor is fresh                                    |
  | `bootstrap_first_admin(email)`                   | `service_role` only             | Works only while `staff_members` is empty                                                              |

  Reads are definer functions too, because they join `auth.users` for sign-in and confirmation dates: `staff_search_customers(query, status, page_size, cursor)`, `staff_get_customer(id)`, `staff_list_employees(include_archived)`, `staff_list_audit(target, actor, action, cursor)`. Customer search uses a `pg_trgm` index on `lower(email)` and `lower(display_name)`. `staff_get_customer` returns the customer's audit history to anyone holding `customers.read` (B4.1).

- **Tests:** for every function: each role and a customer, with and without a fresh second factor; every rule in the table; the audit entry; and that a refused call changes nothing. Two simultaneous demotions of the last two admins cannot both succeed; test this by asserting that `assert_admin_remains` takes the advisory lock.
- **Done when:** every transition in B2.1 and every refusal key in 4.4 has an assertion.

#### P1.10 The `staff-actions` Edge Function

- **Depends on:** P1.9, experiments 3 and 6. **Rests on:** N1, B2.8, B3.3.
- **Files:** `supabase/functions/staff-actions/` (`index.ts`, `actions.ts`, `email.ts`, `deno.json`, tests), `supabase/functions/.env.example`, `supabase/config.toml` (`[functions.staff-actions]` with `verify_jwt = true`), new `src/lib/staff/invoke.ts`, `.github/workflows/ci.yml`.
- **Work.**
  - Request: `POST` with `{ "action": "<name>", ...parameters }`, validated per action with Zod. Response: `{ "ok": true, "followUp": "none" | "done" | "failed" }` or `{ "ok": false, "error": "<key>" }`. A database refusal returns its key with status 403 or 409. `OPTIONS` is answered before authentication, with CORS limited to `SITE_URL`.
  - For each action: call the database function with the caller's token, then do the follow-up with the secret key: `inviteUserByEmail`, `resetPasswordForEmail`, `resend` for confirmations, `mfa.deleteFactor` for each factor, and a notice email.
  - `email.ts` sends through Resend's HTTP API when `RESEND_API_KEY` is set and through Mailpit's send API when `MAIL_CATCHER_URL` is set. Notice text lives in the function, in English.
  - Secrets: `RESEND_API_KEY`, `EMAIL_FROM`, `SUPPORT_EMAIL`, `SITE_URL`, and locally `MAIL_CATCHER_URL`. Local values go in `supabase/functions/.env`, which is ignored by git.
  - `src/lib/staff/invoke.ts` wraps `supabase.functions.invoke('staff-actions', …)` and returns a typed result or throws an error carrying the key.
  - The function forwards the caller's `x-forwarded-for` so the audit entry records it. The address is informative only: someone who calls a database function directly can send any header.
- **Tests:** Deno tests with the Supabase clients and the mail transport stubbed: one per action for the success path, a database refusal, and a failed follow-up. CI gains a step that runs `deno test` and `deno lint` in the function's directory.
- **Done when:** locally, inviting a new address from a script produces an account, an `invited` row, an audit entry and an email in Mailpit.

#### P1.11 Console shell and customers

- **Depends on:** P1.8, P1.10. **Rests on:** B3.6, B3.8, B5.1–B5.5.
- **Files:** new `src/pages/admin/` (`AdminLayout.tsx`, `CustomerList.tsx`, `CustomerDetail.tsx`, `NotAuthorised.tsx`), `src/hooks/staff/useCustomers.ts`, `src/components/admin/` (`ReasonDialog.tsx`, `StatusBadge.tsx`), `src/App.tsx`, `src/components/Sidebar.tsx`.
- **Work.**
  - `/admin/*` is loaded with `React.lazy`, so customers never download it. The routes sit inside `RequireAuth`, then a check that the caller has an active staff role (anyone else gets the ordinary not-found page), then `RequireFreshSecondFactor`.
  - `/admin/customers`: search by email or display name, filter by status, paged by cursor.
  - `/admin/customers/:id`: account details, history, and the actions the caller holds: send password reset, resend confirmation, suspend, reactivate, sign out everywhere. Suspend and reactivate open the reason dialog. A result with `followUp: "failed"` shows a warning with a retry.
  - The sidebar shows "Staff console" to accounts with an active staff role.
- **Tests:** hook tests; page tests for each role's view; `manage-customers.feature`, `customer-password-reset.feature` and `console-access.feature`.
- **Done when:** the seeded customer-service account can find, suspend and reactivate the seeded player, and the player's open session ends on its next request.

#### P1.12 Employees and accepting an invitation

- **Depends on:** P1.11. **Rests on:** N8, B2.2, B2.5–B2.8, B3.7.
- **Files:** new `src/pages/admin/EmployeeList.tsx`, `EmployeeDetail.tsx`, `InviteEmployeeDialog.tsx`, `src/pages/staff/AcceptInvite.tsx`, `src/hooks/staff/useEmployees.ts`, `src/App.tsx`.
- **Work.** `/admin/employees` (admins only; customer service gets the not-authorised page): list with an "include archived" switch, invite, and a detail page with change role, deactivate, reactivate, archive, reset second factor, resend and revoke invite. `/staff/accept` walks an invited person through setting a password if they are new, enrolling a second factor, and accepting.
- **Tests:** `manage-employees.feature`, `invite-employee.feature`; page tests for every state in B2.1.
- **Done when:** the local admin can invite a new address, the invitee can accept from the email in Mailpit, and every action in the list works on them.

#### P1.13 Audit log

- **Depends on:** P1.11. **Rests on:** B4.1–B4.3.
- **Files:** new `src/pages/admin/AuditLog.tsx`, `src/hooks/staff/useAuditLog.ts`.
- **Work.** `/admin/audit` (admins only): newest first, filtered by action, actor and target, paged by cursor, with before and after values shown per entry.
- **Tests:** `audit-log.feature`; a pgTAP test that no role can update or delete an entry.
- **Done when:** every action taken in P1.11 and P1.12 appears with its actor and reason.

#### P1.14 Browser tests

- **Depends on:** P1.12. **Rests on:** D3.
- **Files:** `playwright.config.ts`, `e2e/` (flows and `support/mailbox.ts`, `support/accounts.ts`), `package.json` (`@playwright/test`, `test:e2e`), `.github/workflows/ci.yml`, `eslint.config.js`, `.gitignore`.
- **Work.** The eight flows in 8.5, run against the local stack with the automatic sign-in off. A CI job, `e2e`, starts the stack, serves the function, builds and previews the app, and uploads the trace on failure.
- **Done when:** the job is green twice in a row with no retries.

#### P1.15 Production deployment

- **Depends on:** P1.13. **Rests on:** N3, N9, N10, N11, D4, D5, B2.7.
- **Files:** `netlify.toml`, `supabase/config.toml` (`[remotes.production]`), `scripts/bootstrap-first-admin.ts`, `.github/workflows/deploy.yml`, `package.json` (`netlify-cli` as a pinned dev dependency).
- **Work.** Everything in section 9.
- **Done when:** the checklist in 9.6 passes on `https://dnd.rovani.net`.

#### P1.16 Documentation

- **Files:** `CLAUDE.md`, `README.md`, `SETUP.md`, `docs/bdd.md`, `docs/security-review-2026-06-01.md`, this document.
- **Work.** Replace "No auth is implemented yet" and the environment notes in `CLAUDE.md`; describe local mode and the seeded accounts in the README; mark the security findings that are now fixed; cut this document down to sections 4, 7, 8, 9 and 10 as the standing reference.

#### P1.17 Legal gates (optional)

- **Rests on:** B1.6. Build only if the answer is yes.
- **Work.** A `terms_acceptances` table (account, document, version, time), checkboxes on sign-up that send the versions as metadata, a trigger that records them, and a prompt when a newer version exists.

## 7. Hooking into auth

How later work uses what Phase 1 builds. The names are the ones proposed in section 6.

### 7.1 What the app exposes

| Import                                                                                  | Gives                                                                                           |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `useAuth()` from `@/lib/auth/useAuth`                                                   | `status` (`loading`, `signedOut`, `signedIn`), `account` (id, email, display name), `signOut()` |
| `useAccess()` from `@/lib/auth/useAccess`                                               | `staff` (role and status, or null), `can(permission)`, `secondFactorFresh`                      |
| `RequireAuth`, `RequirePermission`, `RequireFreshSecondFactor` from `@/lib/auth/guards` | Route wrappers                                                                                  |
| `authErrorKey(error)` from `@/lib/auth/errors`                                          | The translation key for any auth, hook or database error                                        |
| `invokeStaffAction(action, params)` from `@/lib/staff/invoke`                           | A staff write, through the Edge Function                                                        |
| `Permission` from `@/lib/auth/useAccess`                                                | `Database['public']['Enums']['staff_permission']`                                               |

`can()` and the guards decide what to show. They do not protect anything. The database does that, and every recipe below ends with a database test for that reason.

### 7.2 Recipes

**Add a page that needs sign-in.** Put its route inside the `RequireAuth` element in `App.tsx`. Nothing else.

**Add a console page.** Put its route under `/admin`, inside `RequirePermission`:

```tsx
<Route element={<RequirePermission permission="audit.read" />}>
  <Route path="audit" element={<AuditLog />} />
</Route>
```

**Show a control only to those who may use it.**

```tsx
const { can } = useAccess();
{
  can('customers.suspend') && <SuspendButton account={account} />;
}
```

**Add a table.** In its migration: enable row-level security, revoke everything from `public`, `anon` and `authenticated`, grant only the operations the app performs, and write one policy per operation. Every policy starts from the active-account check:

```sql
alter table public.things enable row level security;
revoke all on public.things from public, anon, authenticated;
grant select, insert, update, delete on public.things to authenticated;

create policy "Active accounts use things" on public.things
  for all to authenticated
  using ((select private.account_is_active()))
  with check ((select private.account_is_active()));
```

From Phase 2 the condition gains a membership check; the active-account check stays. Add a file under `supabase/tests/` that signs in as each kind of caller and asserts what they can read and write (8.2).

**Add a permission.**

1. Migration A: `alter type public.staff_permission add value 'customers.export';`
2. Migration B: insert the `role_permissions` rows for the roles that get it.
3. `npm run supabase:types`. `Permission` now includes it.
4. Use `private.has_permission('customers.export')` in the policy or function, and `can('customers.export')` in the UI.
5. Add assertions for a role that has it, a role that lacks it, and a customer.

**Add a staff action.**

1. Write `public.staff_<verb>_<noun>(…)` on the pattern in Appendix A, in this order: `private.require_permission`, argument rules, `select … for update` on the target, state rules, the write, `private.record_audit`. Revoke execution from `public`, `anon` and `authenticated`, then grant it to `authenticated`.
2. Raise only the keys in 4.4. A new key needs a translation under `errors.auth`.
3. Add the action to `supabase/functions/staff-actions/actions.ts` with its Zod schema and any follow-up.
4. Call it from a mutation hook with `invokeStaffAction`, and invalidate the queries it changes.
5. Tests: pgTAP for the rules, a Deno test for the function, a hook test, and a scenario.

**Add a staff role.** Migration A adds the value to `staff_role`. Migration B inserts its `role_permissions` rows. The console needs no change unless a screen is specific to the role.

**Handle an auth error.** Never show `error.message`. Use `t(authErrorKey(error))`.

### 7.3 What not to do

- Do not read roles or permissions from the token or from user metadata. Users can edit their own metadata, and a token is up to an hour old.
- Do not put the secret key, or any variable holding it, where Vite can see it. Only names starting `VITE_` reach the browser, and none of them may be secret.
- Do not write to `staff_members`, `audit_log`, `accounts.status` or `accounts.sessions_valid_after` from the app. Only the functions in P1.9 do.
- Do not create a `security definer` function in `public` without revoking execution first and granting it narrowly. Put helpers that the API should not expose in `private`.
- Do not call `auth.uid()` or a helper bare inside a policy. Wrap it as `(select …)` so it is evaluated once per statement.
- Do not use Supabase's ban feature or delete users from the dashboard as a substitute for suspend. Neither ends open sessions, and neither is audited.

## 8. Testing

### 8.1 What each layer proves

| Layer         | Tool and command                                   | Proves                                                                            | Cannot prove                                  |
| ------------- | -------------------------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------- |
| Database      | pgTAP, `npm run test:db`                           | Who can read and write what; every rule in every staff function; grants; the hook | Anything about the UI or email                |
| Unit          | Vitest, `npm run test`                             | Provider, guards, hooks, forms, error mapping, with Supabase mocked               | That the database agrees                      |
| Edge Function | `deno test` in `supabase/functions/staff-actions/` | Validation, the order of steps, the "recorded but not completed" path             | That Supabase's admin calls behave as stubbed |
| Behaviour     | Cucumber, `npm run test:bdd`                       | The scenarios in `features/` against real pages and the in-memory double          | Security: the double enforces nothing         |
| Browser       | Playwright, `npm run test:e2e`                     | Whole flows through real auth, real policies, the function and emailed links      | Edge cases; it is slow, so it stays small     |

The security boundary is tested only by the database layer and the browser layer. A permission change without a database test is not tested.

### 8.2 Database tests

Files live in `supabase/tests/` and end in `_test.sql`. Each begins a transaction, declares a plan, and rolls back. The helpers in Appendix B create accounts and switch the caller:

```sql
begin;
select plan(4);

select tests.create_account('ada@test.dev', 'Ada');
select tests.create_account('cs@test.dev', 'Casey');
select tests.make_staff('cs@test.dev', 'customer_service');

-- Customer service, signed in with a second factor five minutes old.
select tests.sign_in('cs@test.dev', 'aal2', interval '5 minutes');

select throws_ok(
  $$select public.staff_suspend_customer(tests.account_id('ada@test.dev'), '  ')$$,
  'P0001', 'reason_required', 'suspending needs a reason');
select lives_ok(
  $$select public.staff_suspend_customer(tests.account_id('ada@test.dev'), 'spam')$$,
  'customer service suspends a customer');

-- The suspended customer, even with a brand-new token.
select tests.sign_in('ada@test.dev', 'aal1', null, now() + interval '5 seconds');
select is((select count(*) from public.campaigns), 0::bigint, 'a suspended account reads nothing');

-- Back to the owner to inspect what was recorded.
reset role;
select is(
  (select reason from public.audit_log where target_account_id = tests.account_id('ada@test.dev')),
  'spam', 'the suspension is in the audit log');

select * from finish();
rollback;
```

Points that cost time when the reference SQL was verified:

- `tests.sign_in` must floor the issue time to a whole second, as a real token does. Rounding makes cut-off tests fail at random.
- Call `reset role` before reading tables as the owner, and before switching to a different caller's fixtures.
- To test a cut-off, sign in again with an issue time a few seconds ahead; the transaction's clock does not move.
- Count rows relative to a baseline taken at the start. The local database has seed rows.
- Assert grants from the catalog as well as by behaviour. Two assertions belong in every run: `anon` holds no privilege on any table in `public`, and `anon` can execute no function in `public`.

For every table, cover: signed out; an active customer; a suspended account; an account past its cut-off; customer service with and without a fresh second factor; an admin. For every staff function, cover the list in P1.9.

### 8.3 Unit tests

Mock the client as the existing tests do, and set what auth returns:

```ts
vi.mock('@/lib/supabase', () => import('@/test/mocks/supabase'));

describe('RequirePermission', () => {
  setupMockReset();

  it('renders the not-authorised page for customer service', async () => {
    renderWithAuth(<RequirePermission permission="audit.read" />, { access: customerServiceAccess() });
    expect(await screen.findByText(/not authorised/i)).toBeInTheDocument();
  });
});
```

Hook tests for staff reads and writes use `describeListQuery` and `describeCreateMutation` where the shape fits, with `mockRpcResult` or `mockFunctionResult` in place of `mockQueryResult`. Test `authErrorKey` with `it.each` over every key in 4.4 and every Supabase auth error code the app handles.

### 8.4 Behaviour scenarios

Scenarios state the rule in the product's language and bind at the render-app seam:

```gherkin
Scenario: Customer service suspends a customer
  Given "casey@example.com" is signed in as customer service with a fresh second factor
  And a customer account exists for "noisy@example.com"
  When they suspend "noisy@example.com" with the reason "spam"
  Then "noisy@example.com" is shown as suspended
  And the staff action "suspend_customer" was requested with the reason "spam"
```

The double records which staff action was requested and returns whatever the step sets, including refusal keys. It does not decide whether the action is allowed. A scenario that says "a customer cannot suspend an account" therefore asserts what the UI offers and how it shows a refusal, and the matching database test asserts the refusal itself. Name both in the pull request.

### 8.5 Browser tests

Run against the local stack with `VITE_LOCAL_AUTO_SIGN_IN=false`. `e2e/support/mailbox.ts` reads Mailpit's API at `http://127.0.0.1:54311` (`/api/v1/search?query=to:<address>`, then `/api/v1/message/<id>`) and returns the link in the newest message. Each test uses its own random address, so tests do not share state. Second-factor codes are computed in the test from the secret shown at enrolment.

The eight flows:

1. Sign up, confirm from the email, land on the campaign list.
2. Forgot password, reset from the email, sign in with the new password.
3. Signed out, a campaign URL redirects to sign-in and back.
4. An admin invites a new address; the invitee sets a password, enrols a second factor, accepts, and opens the console.
5. Customer service suspends a customer whose session is open in a second browser context; that context is signed out with the suspended message, and sign-in is refused.
6. Reactivate, and the customer signs in again.
7. Sign out of all devices ends a second context's session.
8. A customer who opens `/admin` gets the not-found page; customer service who opens `/admin/employees` gets the not-authorised page.

### 8.6 CI

| Job        | Runs                                                                                                 | Added by    |
| ---------- | ---------------------------------------------------------------------------------------------------- | ----------- |
| `checks`   | Today's steps, plus `deno lint` and `deno test` for the function, and the build check for `dnd.test` | P1.4, P1.10 |
| `database` | `supabase start`, `supabase test db`, `supabase db lint`, the generated-types check                  | P0.3        |
| `e2e`      | `supabase start`, serve the function, build and preview the app, Playwright                          | P1.14       |

All three are required on pull requests. `database` and `e2e` need Docker and add several minutes; `checks` stays fast.

### 8.7 Checklist for a change that touches access

- [ ] The scenario exists and was red before the change.
- [ ] A database test covers each kind of caller in 8.2.
- [ ] No new grant to `anon`; the two catalog assertions still pass.
- [ ] Any new function sets `search_path = ''` and has explicit revokes and grants.
- [ ] New error keys have translations.
- [ ] `src/types/supabase.ts` is regenerated.
- [ ] If a flow in 8.5 changed, its browser test changed with it.

## 9. Deployment

### 9.1 What runs where

| Piece                             | Where                                        | Deployed by                                                          |
| --------------------------------- | -------------------------------------------- | -------------------------------------------------------------------- |
| The app                           | Netlify, `https://dnd.rovani.net`            | The deploy workflow: built on GitHub, published with the Netlify CLI |
| Database                          | Supabase project, Free plan, `us-east-1`     | `supabase db push --remote`                                          |
| Auth settings and email templates | The same project                             | `supabase config push`, from `config.toml`                           |
| `staff-actions`                   | The same project                             | `supabase functions deploy staff-actions`                            |
| Email                             | Resend, sending as `no-reply@dnd.rovani.net` | Configured once                                                      |

### 9.2 One-time setup

1. **Resend.** Add the domain `dnd.rovani.net` and create the DNS records its dashboard lists (the exact host names were not verified for this plan). Add a DMARC record. Leave open and click tracking off; tracking rewrites links and breaks the confirmation page. Create an API key limited to sending.
2. **Supabase.** Create the project in `us-east-1` and keep the database password in a password manager. Confirm that the Data API exposes only the `public` schema. Enable two-factor sign-in on your own Supabase account: it is the route around every control in this document.
3. **`config.toml`.** Add the production overrides and replace the placeholder with the project's reference:

   ```toml
   [remotes.production]
   project_id = "<project ref>"

   [remotes.production.auth]
   site_url = "https://dnd.rovani.net"
   additional_redirect_urls = []
   enable_signup = false

   [remotes.production.auth.rate_limit]
   email_sent = 30

   [remotes.production.auth.email]
   max_frequency = "60s"

   [remotes.production.auth.email.smtp]
   enabled = true
   host = "smtp.resend.com"
   port = 465
   user = "resend"
   pass = "env(RESEND_API_KEY)"
   admin_email = "no-reply@dnd.rovani.net"
   sender_name = "DnD Maintainer"
   ```

   `enable_signup` here is the project-wide switch. Do not turn off `[auth.email] enable_signup`: that disables email sign-in altogether.

4. **Netlify.** Create the site without connecting it to the repository, so that Netlify never builds anything and no build credits are used. If the site is already connected, unlink the repository or stop builds in the site's settings. Add `netlify.toml`, which the CLI reads for redirects and headers:

   ```toml
   [build]
   publish = "dist"

   [[redirects]]
   from = "/*"
   to = "/index.html"
   status = 200

   [[headers]]
   for = "/*"
   [headers.values]
   X-Frame-Options = "DENY"
   X-Content-Type-Options = "nosniff"
   Referrer-Policy = "strict-origin-when-cross-origin"
   ```

   Create a Netlify personal access token and note the site ID; the workflow needs both. With no repository connected there are no deploy previews, which matters because a preview would be a second public site pointed at the production database. Attach the domain and let Netlify issue the certificate. A Content-Security-Policy header is worth adding once the app's sources are listed; it is not part of Phase 1.

5. **GitHub.** Create an environment named `production` with yourself as required reviewer, holding the secrets in 9.3 and two plain variables, `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. The workflow never sets `VITE_LOCAL_AUTO_SIGN_IN`.

### 9.3 Secrets

| Secret                                    | Held in                                                          | Used for                                |
| ----------------------------------------- | ---------------------------------------------------------------- | --------------------------------------- |
| Supabase publishable key and URL          | GitHub `production` environment, as variables (public by design) | Building the app                        |
| `NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID`   | GitHub `production` environment                                  | Publishing the app                      |
| Supabase secret key                       | Supabase only; the function receives it automatically            | Admin calls in `staff-actions`          |
| Supabase access token                     | GitHub `production` environment                                  | The CLI in the deploy workflow          |
| Database password                         | GitHub `production` environment; password manager                | `db push`, `db dump`                    |
| `RESEND_API_KEY`                          | GitHub `production` environment; Supabase function secrets       | SMTP settings at `config push`; notices |
| `EMAIL_FROM`, `SUPPORT_EMAIL`, `SITE_URL` | Supabase function secrets                                        | Notices (not secret; kept with the key) |

The secret key is never placed in Netlify, in GitHub, in a `VITE_` variable, or in the repository. The bootstrap script in 9.4 is the one time it is used outside Supabase, from your machine, read from the environment.

### 9.4 First launch

Done by hand once, from a clean checkout of `main`; this is the checklist D4 refers to.

1. `npx supabase login`, then `npx supabase link --project-ref <ref>`.
2. `npx supabase db push --remote --dry-run`, read the list, then `npx supabase db push --remote`. Never pass `--include-seed`.
3. `RESEND_API_KEY=… npx supabase config diff`, read it, then `npx supabase config push`. This sets the auth settings, the hook, the templates and SMTP.
4. `npx supabase secrets set RESEND_API_KEY=… EMAIL_FROM='DnD Maintainer <no-reply@dnd.rovani.net>' SUPPORT_EMAIL=support@rovani.net SITE_URL=https://dnd.rovani.net`
5. `npx supabase functions deploy staff-actions`.
6. Build and publish the app: `VITE_SUPABASE_URL=… VITE_SUPABASE_PUBLISHABLE_KEY=… npm run build`, then `NETLIFY_AUTH_TOKEN=… NETLIFY_SITE_ID=… npx netlify-cli deploy --prod --dir=dist --no-build`.
7. Create the first admin: `FIRST_ADMIN_EMAIL=… SUPABASE_URL=… SUPABASE_SECRET_KEY=… npx tsx scripts/bootstrap-first-admin.ts`. The script invites the address and calls `bootstrap_first_admin`, which works only while no staff exist. Open the email, set a password, enrol a second factor and a spare, and accept.
8. Run the checklist in 9.6.

### 9.5 Later releases, and going back

`.github/workflows/deploy.yml` is the only way anything reaches production after the first launch. Its only trigger is `workflow_dispatch`, so it never runs on a push or a merge. It takes a branch, tag or commit to deploy, waits for approval on the `production` environment, and holds a concurrency lock so that two runs cannot overlap. It has three checkboxes, all ticked by default, so that one part can be deployed alone: database and settings, Edge Function, app.

Steps, in this order, each stopping the run if it fails:

1. Check out the commit, `npm ci`, and run `typecheck`, `lint` and `test` as a last gate.
2. **Database and settings.**
   1. `npx supabase db dump --remote` for the schema and again with `--data-only`, kept as an encrypted artifact for a short retention. The Free plan has no other backup (N9).
   2. `npx supabase db push --remote --dry-run`, printed to the log, then `npx supabase db push --remote --yes`.
   3. `npx supabase config push --yes`.
3. **Edge Function.** `npx supabase functions deploy staff-actions --use-api`.
4. **App.** `npm run build` with the two `VITE_` variables, fail if `dist/` contains `dnd.test`, then `npx netlify-cli deploy --prod --dir=dist --no-build --message "<commit>"`.
5. Print the checklist in 9.6 into the run summary.

The database goes first and the app last, so a failure part-way leaves the previous app running against a newer database. Migrations must therefore leave the previous app working: add before you remove, and remove in a later release.

The workflow is a sketch until P1.15 runs it; confirm the Netlify CLI's flags against the version it installs, and pin that version as a dev dependency.

Going back:

| What broke     | Do                                                                                                                                                                      |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The app        | Run the workflow on the previous commit with only "app" ticked, or publish the previous deploy from Netlify's deploy list, which takes effect at once and uses no build |
| The function   | Run the deploy workflow's function step on the previous commit                                                                                                          |
| Auth settings  | Run `config push` from the previous commit                                                                                                                              |
| A migration    | Write a new migration that corrects it. Migrations are not reversed. Restoring the dump is the last resort and loses writes                                             |
| The token hook | See 10.5                                                                                                                                                                |

### 9.6 Checks after every deployment

- [ ] A request with only the publishable key returns no rows from `campaigns` and cannot call `my_access`.
- [ ] Sign-in works, and a reload keeps the session.
- [ ] Sign-up is refused (until Phase 2).
- [ ] A password reset email arrives from `no-reply@dnd.rovani.net`, passes SPF and DKIM, and its link opens the confirm page on `dnd.rovani.net`.
- [ ] The console asks for a second factor, and an admin can open the audit log.
- [ ] Suspend a test account: its open session stops, and its sign-in shows the suspended message. Reactivate it.
- [ ] `npx supabase issues --type security` reports nothing new.
- [ ] The deployed bundle does not contain `dnd.test`.

## 10. Operations

Procedures for the person running the service. Each says where the action is recorded, because several of them happen outside the console and so outside the audit log.

### 10.1 Create the first admin

Step 7 of 9.4. It records `system.bootstrap_first_admin` in the audit log and cannot be repeated.

### 10.2 Every admin is locked out

When no admin can sign in or pass the second factor, repair it in the Supabase SQL editor, which runs as the owner:

1. If the account is suspended: set `accounts.status` to `active`.
2. If the second factor is lost: delete the user's factors under Authentication in the dashboard, then have them sign in and enrol again.
3. If no admin role is active: set one `staff_members` row to `role = 'admin'`, `status = 'active'`.
4. Insert an `audit_log` row by hand saying what was done and why, with `action = 'system.manual_repair'`.

### 10.3 An employee loses their second factor

Another admin uses "reset second factor" in the console. The employee is signed out everywhere, signs in, and enrols again before the console opens. The last admin follows 10.2.

### 10.4 Suspected account takeover

For a customer: sign them out everywhere, send a password reset, and suspend only if abuse continues. For an employee: deactivate first, which removes the staff powers at once, then reset the second factor and send a reset. Read the audit log for what the account did.

### 10.5 The token hook is failing

Symptom: nobody can sign in, and open sessions end as their tokens come up for reissue. Set `enabled = false` under `[auth.hook.custom_access_token]` and run `config push`, or switch the hook off under Authentication → Hooks in the dashboard. This is safe for a short time: the policies still refuse suspended and cut-off accounts, and the only loss is that such an account can obtain tokens that do nothing. Fix the function with a new migration and switch the hook back on.

### 10.6 The project is paused

The Free plan pauses a project after about a week without activity. Restore it from the Supabase dashboard; it takes a few minutes. Moving to Pro ends this (N9).

### 10.7 Backups and restore

The only backups are the dumps taken by the deploy workflow. Before public sign-up opens, either move to Pro or schedule the dump daily. Rehearse a restore into a local database once before launch.

### 10.8 A request to erase an account

Until self-service deletion exists (B1.8): confirm the request comes from the account's address, export what the person asks for, then delete the user under Authentication in the dashboard. The `accounts` row goes with it, and campaigns the account created keep existing with the creator cleared. Audit entries about the account remain and refer to an id that no longer resolves. Record the erasure by hand as in 10.2. Decide before Phase 2 what happens to campaigns the person owns.

### 10.9 A customer has lost access to their email address

There is no console action for this (B3.5). An admin changes the address in the dashboard only after an identity check that you define and write down here before launch, and records it as in 10.2. Treat every such request as a possible takeover.

### 10.10 Rotating keys

- **Resend key:** create a new one, set it in GitHub and with `supabase secrets set`, run `config push`, then delete the old one.
- **Supabase secret key:** create a new one in the dashboard and delete the old one. The function picks the new one up; nothing else holds it.
- **Database password:** reset it in the dashboard and update the GitHub secret.
- **Publishable key:** replace the variable in GitHub and run the deploy workflow with only "app" ticked.
- **Netlify token:** create a new one, update the GitHub secret, and delete the old one.

### 10.11 What to look at

Weekly while the service is small: the audit log for actions you did not expect; Supabase's auth logs for bursts of failed sign-ins (the Free plan keeps one day); Resend for bounces and complaints; `npx supabase issues --type security`; and the Edge Function's logs for follow-ups that failed.

## 11. Open questions

Every question carries a recommended answer. **Anything you leave unanswered takes the recommendation.** Answer inline under a question, or reply with IDs (for example `N4 ok; B2.1 change …; C1 show NPCs`).

Part A is answered; see section 3. Part N exists because of the Part A answers. Parts B, C and D are as in draft 1, except where marked _revised_. Sections 6–10 assume the recommended answer to every question here, and each work package names the questions it rests on.

### Part N: raised by the Part A answers

**N1. Privileged code.** Confirm Supabase Edge Functions after reading the options in 4.4, or pick another. The plan assumes yes.

**N2. Local mode.** Confirm the design in 4.5, or say what to change. The plan assumes yes.

**N3. Public sign-up before Phase 2.** Because Phase 1 does not restrict campaigns by owner, every signed-in account can read and change every campaign. **Recommended: public sign-up stays switched off on `dnd.rovani.net` until Phase 2.** Phase 1 still builds the sign-up screens, and they work locally. Until Phase 2, production accounts are created by a staff invite or in the Supabase dashboard. The alternative is to bring "only its owner can see a campaign" into Phase 1, which is about three more work packages and lets sign-up open with Phase 1.

**N4. What deactivating an employee does to their login.** With one login for both sides, **recommended: deactivate and archive remove the staff powers only.** The person can still sign in and use the product as a customer. Blocking the login altogether is the separate "suspend" action.

**N5. Who may act on an account that holds a staff role.** **Recommended: admins only.** Customer service cannot suspend such an account, send it a reset or sign it out, and does not see it in the customer list. The "at least one active admin" rule counts only admins whose accounts are not suspended, so suspending the last one is refused. Once a staff role is archived, the account is an ordinary customer account again.

**N6. When the second factor is asked for.** **Recommended: on opening the staff console, and again 12 hours later.** The campaign side of the same login never asks. The alternative is to ask at every sign-in for any account that holds a staff role, which is simpler to build but interrupts you each time you sign in just to play. This replaces B1.9.

**N7. How long emailed links last.** Supabase has one setting for confirmation, recovery and invite links together. **Recommended: 24 hours for all of them.** The default of one hour is short for an invite, or for a sign-up confirmation read the next morning. A staff invitation itself stays open for seven days: if the link in the email has expired, an admin resends it.

**N8. Inviting someone who already has an account.** **Recommended:** they get an email and accept the role while signed in. An address with no account gets one created by the invite, with a link to set a password. In both cases the role becomes active only after the person enrols a second factor.

**N9. The Free plan.** Two consequences: the project is paused after about a week of low activity, and nothing is backed up automatically. **Recommended: accept both while you are the only user**, and move to the Pro plan before public sign-up opens. Until then a pause is undone from the Supabase dashboard, and the deployment steps take a `supabase db dump` before every migration.

**N10. Three small confirmations.** The Supabase region: **recommended `us-east-1`**. The sender of system email: **recommended `DnD Maintainer <no-reply@dnd.rovani.net>`**, which means adding Resend's DNS records for `dnd.rovani.net`. _Corrected in draft 3:_ Supabase's SMTP settings have no reply-to field, so sign-in emails cannot route replies to `support@rovani.net`. They name that address in the body instead. Notices sent by the function do set it as reply-to. Renaming the UI from "D&D Keeper" to "DnD Maintainer": **recommended as part of Phase 1.**

**N11. Netlify publishing.** _Decided:_ Netlify builds nothing, because its builds use credits. A GitHub Actions workflow that runs only when started by hand deploys the database migrations, the settings, the Edge Function and the app, in that order (9.5).

**N12. Security notification emails.** Supabase can email an account holder when their password, email address or second factor changes. **Recommended: on for all four.** They are the only warning a person gets of a takeover.

### Part B: Phase 1 behaviour

#### Sign-up and sign-in

**B1.1 Sign-in methods at launch.** (a) Email and password only. (b) Also emailed magic links. (c) Also social sign-in, such as Discord or Google. **Recommended: (a)** for Phase 1, built so that (c) can be added without reworking accounts. Discord is the natural next step, since that is where most groups organise.

**B1.2 Who may sign up** _(revised)_. When public sign-up opens in Phase 2: open to anyone, with the email confirmed before the first sign-in, as the old specs say? And a CAPTCHA (Cloudflare Turnstile) on sign-up, sign-in and password reset? **Recommended: yes to both, with the CAPTCHA added when sign-up opens.** It is not needed while sign-up is closed.

**B1.3 Password rules** _(revised)_. Supabase applies one rule to every account. The local setting today is six characters with no other rule. **Recommended: at least 10 characters, with no required character classes.** Supabase's leaked-password check needs the Pro plan, so it waits for the move in N9.

**B1.4 Hiding whether an email is registered** _(revised)_. The old specs hide this on every public form. Keep the policy? Two details need a ruling either way.

1. The old specs say that signing up with an address that is already registered sends that address an "account already exists" notice. Supabase returns the same success response for a registered address, and its documentation describes no such notice, so the notice would need custom code. **Recommended: drop the notice.** What the visitor sees on screen stays as the specs describe.
2. The old specs give a locked account the same "invalid credentials" message as a wrong password. A suspended customer then cannot tell why sign-in fails. Under 4.2 the block applies when the token is issued, after the password has been checked, so a specific message reveals nothing to someone who does not know the password. **Recommended: say "this account is suspended" and show the support address.**

**B1.5 What a customer provides at sign-up.** **Recommended: email, password and a display name.** The display name is what DMs, fellow players and staff see. Is there anything else you want, such as an avatar or time zone?

**B1.6 Legal gates at sign-up.** A public service that children may use normally needs two things: acceptance of terms of service and a privacy policy, recorded with version and date, and an age confirmation. Do those documents exist, and do you want either gate? **Recommended: both, built in Phase 1 and required when sign-up opens**, with the text supplied by you.

**B1.7 Account settings a customer can change in Phase 1.** **Recommended: display name; password (the current password is required); email (confirmed at both the old and the new address, as `config.toml` already specifies); and "sign out of all devices".** Add or remove anything?

**B1.8 Deleting an account.** The old specs say accounts are never destroyed. Privacy law (GDPR, CCPA) gives people a right to erasure regardless.

- (a) No self-service deletion in Phase 1. A written staff procedure handles requests by hand.
- (b) A self-service "delete my account" in Phase 1.

**Recommended: (a).** What deletion does to the campaigns a person owns has to be decided before Phase 2 in either case.

**B1.9 How long a sign-in lasts** _(replaced by N6)_. A sign-in lasts until sign-out, for everyone.

#### Employees

**B2.1 Staff role states** _(revised)_. Proposed: _invited_ → _active_ ⇄ _deactivated_ → _archived_.

- _Deactivated_: the staff powers are switched off. The person is still listed as staff, and an admin can reactivate them.
- _Archived_: the staff role has ended. The person is hidden from the default staff list and kept in the audit log.

Is that the difference you intend? Two details:

1. Can an archive be undone? **Recommended: no.** A returning employee is invited again.
2. Must someone be deactivated first? **Recommended: yes.** Archive is available only from _deactivated_, or from _invited_ when the invite was never accepted.

**B2.2 Invites** _(revised)_. **Recommended:** only admins invite, and the admin chooses the role when inviting. A pending invite can be resent or revoked. N7 and N8 cover how long it lasts and what accepting involves. Should invites be restricted to one email domain?

**B2.3 Staff roles.** Are there only two, admin and customer service, or do you foresee others, such as read-only support, billing or content? **Recommended: two for now**, defined as a role-to-permission table in one place so that a third is a small change. The table is fixed in code and cannot be edited in the console.

**B2.4 Admins acting on other admins.** The old specs treat all admins as equals who can demote one another, with a floor of one active admin. **Recommended: keep that, with no protected "owner" admin.** A documented emergency procedure, using the Supabase dashboard, restores an admin if every admin is locked out.

**B2.5 Admins acting on themselves.** **Recommended: an admin may demote themselves while another active admin remains, as the old specs say, but cannot deactivate or archive themselves.**

**B2.6 An employee's lost password or second factor** _(revised)_. **Recommended: employees use the ordinary "forgot password" email, and an admin can trigger that email for them. An admin can also reset their second factor.** Supabase has no recovery codes, so each employee is prompted to enrol a second authenticator as a spare.

**B2.7 The first admin** _(revised)_. Locally the seed creates it (4.5). **Recommended for production: a one-time script** that reads an email address from the environment, invites that person and records them as an admin. A migration cannot call the auth service and should not contain an email address.

**B2.8 Telling employees about changes.** Should an employee be emailed when their role changes or they are deactivated? **Recommended: yes for role changes**, which the person should know about, **and no for deactivation and archive.**

#### Customers

**B3.1 What "activate" means.**

- (a) Lifting a suspension and nothing more.
- (b) Also confirming an account by hand when the customer never received the confirmation email.
- (c) An approval gate: new accounts are inactive until staff activate them.

**Recommended: (a), plus a separate "resend confirmation email" action.** If staff confirm an address on a customer's behalf, nothing has checked that the customer owns it.

**B3.2 What a suspended customer can do.** (a) Nothing: no sign-in, open sessions end at once, and all their data is kept untouched. (b) Sign in with read-only access, so that they can view or export. **Recommended: (a).**

**B3.3 Suspension details.** **Recommended:** a written reason is required and only staff can see it. A suspension lasts until it is lifted, with no timed expiry. The customer is emailed on suspension and on reactivation, in neutral wording that leaves out the reason. Change any of these?

**B3.4 A password reset sent by staff.** As in the old specs, the customer receives the standard reset email at the address on file, and staff never see or set a password. Confirm? **Recommended addition: a separate "sign out of all devices" action** for a suspected break-in. Sending the reset email does not itself end sessions.

**B3.5 A customer who has lost access to their email.** Changing the address on an account at the holder's request is the classic way accounts get stolen.

- (a) Not in the console. An admin handles it by hand, following a written identity check.
- (b) A console action for admins only, with a required reason.
- (c) Customer service can do it too.

**Recommended: (a).**

**B3.6 What staff can see about a customer.**

- (a) Account data only: email, display name, status, sign-up date, last sign-in, whether the email is confirmed, and from Phase 2 the names of the campaigns they belong to. Never campaign contents.
- (b) Also a read-only view of their campaigns and characters, for support.

**Recommended: (a).** If (b) is likely later, say so now, because it adds a staff read path to the policies on every table. Note that an employee who signs in is also a customer, and in Phase 1 every active account can read every campaign (N3). So (a) only starts to mean something in Phase 2.

**B3.7 What customer service can see of employees** _(revised; see N5)_. **Recommended: nothing.** The staff list and every action on an account that holds a staff role are for admins only.

**B3.8 Expected scale.** Roughly how many customer accounts in the first year: hundreds, thousands, more? **Recommended assumption: up to about 50,000**, which means paging and search by email and display name are done by the database.

**B3.9 Bulk actions.** Should staff be able to suspend or reactivate many customers at once? **Recommended: not in Phase 1.**

#### Audit log

**B4.1 What is recorded and who sees it.** **Recommended:** every staff action is recorded with who did it, what it was, whom it affected, the values before and after, the reason, the time and the staff member's IP address. Nobody can edit or delete an entry. Admins can browse the whole log. Customer service sees the history on a customer's page, so that they can tell why someone was suspended.

**B4.2 Which actions need a typed reason.** **Recommended: suspend, deactivate, archive and demote require one. It is optional for the rest.**

**B4.3 How long entries are kept.** **Recommended: indefinitely for now**, revisited when the privacy policy is written.

#### Staff console

**B5.1 Where the console lives.** (a) Inside the same app under `/admin`, loaded as a separate bundle that customers never download. (b) A separate site, such as `admin.dnd.rovani.net`. **Recommended: (a)**, with one sign-in page for everyone.

**B5.2 What an employee sees** _(revised)_. An employee sees the ordinary app, plus a "Staff console" entry in the sidebar that customers do not have. After sign-in everyone lands on their campaign list. Confirm?

**B5.3 Screens.** Proposed: _Staff_ (list, invite, and a detail page with role and status actions), _Customers_ (search, and a detail page with reset, suspend and reactivate), _Audit log_, and _My account_. Do you want anything else in Phase 1, such as sign-up or activity figures? **Recommended: nothing else.**

**B5.4 Opening a screen you may not use.** **Recommended:** a customer who opens `/admin` gets the ordinary not-found page, so that the console is not advertised. A customer-service employee who opens an admin-only screen gets a "not authorised" page.

**B5.5 Screen sizes.** **Recommended: the console is built for desktop and stays usable on a tablet.** The sign-in, sign-up and reset screens work on phones like the rest of the app.

### Part C: later phases

None of these blocks Phase 1, but each can change a table or policy that Phase 1 creates.

**C1. What can a player see in a campaign?** The old specs say characters only. Your outline says read-only access to the campaign. Row-level security hides rows and cannot hide columns, so anything for the DM's eyes only that sits on a shared row has to move to its own table. A proposed ruling per item:

| Item                                               | Do players see it? |
| -------------------------------------------------- | ------------------ |
| Campaign name, description, setting, status        | Yes                |
| Player characters, including other players'        | Yes, full sheets   |
| NPCs                                               | No                 |
| Sessions: number, name, date, summary, XP and loot | Yes                |
| Session notes                                      | No                 |
| Encounters                                         | No                 |
| Notes                                              | No                 |
| The campaign's DM notes field                      | No                 |

Mark any row you would change. A "reveal to players" switch per item can come later.

**C2. Players who never create an account.** Today a character's player is a typed name, and plenty of groups have a DM who runs everything. **Recommended: keep the typed name alongside the new link to a player's account**, so that a DM can run a table whose players never sign up.

**C3. Characters** _(revised to match section 3)_. Decided: a character belongs to zero or one campaign, and a clone is a separate character that records its source. Still open:

1. Who approves attaching a character to a campaign? **Recommended: any DM of that campaign.** A DM attaching their own character needs no approval.
2. Can an attached character be detached again, or is cloning the only way out? **Recommended: no detaching.** A character attached to a campaign stays with it, and its owner clones it to play elsewhere.
3. Who may clone a character, and where does the clone start? **Recommended: its owner, the player assigned to it, and any DM of its campaign.** The clone belongs to whoever made it. A DM's clone stays in the campaign, as the clone button works today. Anyone else's starts without a campaign.
4. While an attachment waits for approval, who sees the character? **Recommended: its owner and the campaign's DMs.** A rejected character stays with its owner, unattached.
5. When a player leaves a campaign or is removed, what happens to the characters they brought? **Recommended: they stay in the campaign, unassigned, and the player can still see and clone the ones they own.**
6. Unchanged from draft 1 unless you object: a character that uses a sourcebook the campaign does not allow is let through with a warning on the approval screen; once attached, the assigned player edits freely with no approval of edits; there is no limit on characters without a campaign.

**C4. Whom a DM can invite.** The old specs allow registered users only, invited by email. The invite shows in the app and arrives by email, and it never expires.

- (a) Keep registered users only.
- (b) Any email address. Someone without an account is asked to sign up, and joins on completing it.
- (c) Also a shareable join link per campaign.

**Recommended: (b), with (c) later.** A DM's friends usually have no account yet. The consequence for Phase 1 is that sign-up and email confirmation carry a "continue to" destination from the start.

**C5. Changing a campaign's owner** _(revised)_. Decided: the owner or an employee can do it. Proposed detail for Phase 2:

1. When the owner hands over, the new owner must already be a DM of the campaign, and the change takes effect at once.
2. When an employee does it, any account can be the target. It becomes a DM of the campaign and its owner. This also works when the current owner is suspended.
3. The previous owner stays on as a DM unless removed in the same step.
4. Both people are emailed, and an employee's change is recorded in the audit log.

Would you change anything?

**C6. A suspended owner's campaign.** When the owner of a shared campaign is suspended, do the other members keep their access? **Recommended: yes.** The campaign carries on until the suspension is lifted or an employee changes the owner.

**C7. The export screen.** Today it exports any campaign as SQL. From Phase 2 the database returns only the campaigns the signed-in account belongs to, so the screen narrows by itself. **Recommended: keep it, limited to campaigns the account is a DM of, as a customer's way to take their data with them.**

**C8. Portraits.** **Recommended: images stay readable by anyone who has the URL, which contains the character's random ID. Uploading, replacing and deleting are limited to people who may edit that character.** The alternative is private images behind signed URLs, which costs more code and slower pages.

**C9. What campaign members see of each other.** **Recommended: display names only.** One customer never sees another's email address, except that a DM sees the addresses they typed into their own pending invites.

**C10. Old decisions for Phases 2 and 3 that carry forward unless you object** _(revised)_. An invite gives no access until it is accepted. A DM can revoke a pending invite. A character has zero or one assigned player, and assigning a new player replaces the previous one. Only DMs assign characters. A non-member who opens a campaign link is told they are not authorised, not that the campaign does not exist.

### Part D: testing, deployment and operations

**D1. Specs first.** The repository's rule is that feature files drive development. **Recommended: Phase 0 rewrites the eleven draft files to this model and adds features for the staff console before any app code is written.**

**D2. Database tests in CI.** Row-level security is the only security boundary, and no test touches it today. **Recommended: pgTAP tests (SQL-level tests run by `supabase test db`) for every policy and staff function, in a new CI job that starts the local Supabase stack in Docker.** That adds a few minutes to each run. The existing quick checks stay as they are.

**D3. Browser tests.** Sign-up confirmation, invite acceptance and password reset all travel through an emailed link, which a mock cannot exercise. **Recommended: a small Playwright suite of about eight flows, run against the local stack and its mail catcher.** It is a new dev dependency and a new CI job.

**D4. Who deploys** _(decided; see N11)_. A GitHub Actions workflow, started only by hand and gated by an approval, deploys everything: migrations, settings, the Edge Function, and the app through the Netlify CLI. The first deployment is done by hand from your machine (9.4), because the first admin has to be created then.

**D5. The first launch** _(revised)_. **Recommended:** deploy, create the first admin with the script, and exercise the console. Public sign-up stays off until Phase 2 (N3).

**D6. Error tracking.** Do you want an error-tracking service, such as Sentry, wired into the app and the Edge Function? **Recommended: not in Phase 1.** Supabase's logs and the audit log are enough to start.

**D7. The form of the plan.** **Recommended: work packages the size of one pull request, each listing the files it touches, the tests that prove it and an acceptance check**, written so that a contributor or coding agent who has not seen this conversation can carry one out. Should a GitHub milestone with one issue per package follow once you approve the plan?

**D8. Deadline and cuts.** Is there a target date? If Phase 1 had to shrink, which would you drop first: the legal gates (B1.6), the browser suite (D3), or the staff emails about role changes and suspensions (B2.8, B3.3)?

## Appendix A: reference SQL

The starting point for the migrations in P1.1, P1.2, P1.5 and P1.9, split into those four files when used. It was verified as described in 4.8. `staff_suspend_customer`, `staff_accept_invite` and `bootstrap_first_admin` are the worked examples for P1.9; the other functions in that package follow the first one.

```sql
-- Reference SQL for packages P1.1, P1.2, P1.5 and the pattern for P1.9.

-- ---------------------------------------------------------------------------
-- P1.1 Accounts and roles
-- ---------------------------------------------------------------------------
-- Stop automatic grants at the source. Everything below grants explicitly.
alter default privileges for role postgres revoke execute on functions from public;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated, service_role;

create schema private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create type public.account_status as enum ('active', 'suspended');
create type public.staff_role as enum ('admin', 'customer_service');
create type public.staff_status as enum ('invited', 'active', 'deactivated', 'archived');
create type public.staff_permission as enum (
  'customers.read',
  'customers.send_password_reset',
  'customers.resend_confirmation',
  'customers.suspend',
  'customers.sign_out_everywhere',
  'staff.read',
  'staff.invite',
  'staff.change_role',
  'staff.deactivate',
  'staff.archive',
  'staff.reset_second_factor',
  'audit.read'
);

create table public.accounts (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 80),
  status public.account_status not null default 'active',
  sessions_valid_after timestamptz not null default '-infinity',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index accounts_email_key on public.accounts (lower(email));

create table public.staff_members (
  account_id uuid primary key references public.accounts (id) on delete cascade,
  role public.staff_role not null,
  status public.staff_status not null default 'invited',
  second_factor_exempt boolean not null default false,
  invited_by uuid,
  invited_at timestamptz not null default now(),
  accepted_at timestamptz,
  status_changed_at timestamptz not null default now()
);

create table public.role_permissions (
  role public.staff_role not null,
  permission public.staff_permission not null,
  primary key (role, permission)
);

insert into public.role_permissions (role, permission)
select 'admin'::public.staff_role, p from unnest(enum_range(null::public.staff_permission)) as p
union all
select 'customer_service'::public.staff_role, p from unnest(enum_range(null::public.staff_permission)) as p
where p::text like 'customers.%';

create table public.audit_log (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor_id uuid,
  action text not null,
  target_account_id uuid,
  before jsonb,
  after jsonb,
  reason text,
  ip text
);
create index audit_log_target_idx on public.audit_log (target_account_id, occurred_at desc);
create index audit_log_occurred_idx on public.audit_log (occurred_at desc);

alter table public.accounts enable row level security;
alter table public.staff_members enable row level security;
alter table public.role_permissions enable row level security;
alter table public.audit_log enable row level security;

-- Never rely on default privileges: local and hosted projects can differ.
revoke all on public.accounts, public.staff_members, public.role_permissions, public.audit_log
  from public, anon, authenticated;
grant select on public.accounts, public.staff_members, public.audit_log to authenticated;
grant update (display_name) on public.accounts to authenticated;

-- Helpers ---------------------------------------------------------------------

create function private.account_is_active() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.accounts a
    where a.id = (select auth.uid())
      and a.status = 'active'
      and to_timestamp(((select auth.jwt()) ->> 'iat')::double precision) >= a.sessions_valid_after
  );
$$;

create function private.second_factor_is_fresh() returns boolean
language sql stable set search_path = ''
as $$
  select coalesce((select auth.jwt()) ->> 'aal', 'aal1') = 'aal2'
     and exists (
       select 1
       from jsonb_array_elements(
              case when jsonb_typeof((select auth.jwt()) -> 'amr') = 'array'
                   then (select auth.jwt()) -> 'amr' else '[]'::jsonb end) as m
       where m ->> 'method' = 'totp'
         and to_timestamp((m ->> 'timestamp')::double precision) > now() - interval '12 hours'
     );
$$;

create function private.is_staff(p_account_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.staff_members s
    where s.account_id = p_account_id and s.status <> 'archived'
  );
$$;

create function private.has_permission(p_permission public.staff_permission) returns boolean
language sql stable security definer set search_path = ''
as $$
  select private.account_is_active()
     and exists (
       select 1
       from public.staff_members s
       join public.role_permissions rp on rp.role = s.role
       where s.account_id = (select auth.uid())
         and s.status = 'active'
         and rp.permission = p_permission
         and (s.second_factor_exempt or private.second_factor_is_fresh())
     );
$$;

revoke execute on all functions in schema private from public;
grant execute on function
  private.account_is_active(),
  private.second_factor_is_fresh(),
  private.is_staff(uuid),
  private.has_permission(public.staff_permission)
to authenticated;

-- Policies --------------------------------------------------------------------

create policy "Accounts: own row, or staff with permission" on public.accounts
  for select to authenticated
  using (
    (select private.account_is_active())
    and (
      id = (select auth.uid())
      or (
        (select private.has_permission('customers.read'))
        and (not private.is_staff(id) or (select private.has_permission('staff.read')))
      )
    )
  );

create policy "Accounts: rename yourself" on public.accounts
  for update to authenticated
  using ((select private.account_is_active()) and id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Staff: own row, or staff with permission" on public.staff_members
  for select to authenticated
  using (
    (select private.account_is_active())
    and (account_id = (select auth.uid()) or (select private.has_permission('staff.read')))
  );

create policy "Audit log: staff with permission" on public.audit_log
  for select to authenticated
  using ((select private.has_permission('audit.read')));

-- New users -------------------------------------------------------------------

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.accounts (id, email, display_name)
  values (
    new.id,
    new.email,
    left(coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
      nullif(split_part(new.email, '@', 1), ''),
      'Adventurer'), 80)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.handle_user_email_change() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.accounts set email = new.email, updated_at = now() where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function private.handle_user_email_change();

revoke execute on function private.handle_new_user(), private.handle_user_email_change() from public;

-- What the app asks at start-up ---------------------------------------------------

create function public.my_access() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'account', jsonb_build_object(
      'id', a.id, 'email', a.email, 'display_name', a.display_name, 'status', a.status),
    'session', case
      when a.status = 'suspended' then 'suspended'
      when to_timestamp(((select auth.jwt()) ->> 'iat')::double precision) < a.sessions_valid_after then 'revoked'
      else 'ok' end,
    'staff', (
      select jsonb_build_object('role', s.role, 'status', s.status, 'second_factor_exempt', s.second_factor_exempt)
      from public.staff_members s
      where s.account_id = a.id and s.status <> 'archived'),
    'permissions', coalesce((
      select jsonb_agg(rp.permission order by rp.permission)
      from public.staff_members s
      join public.role_permissions rp on rp.role = s.role
      where s.account_id = a.id and s.status = 'active'), '[]'::jsonb),
    'second_factor_fresh', private.second_factor_is_fresh()
  )
  from public.accounts a
  where a.id = (select auth.uid());
$$;

revoke execute on function public.my_access() from public, anon;
grant execute on function public.my_access() to authenticated;

-- ---------------------------------------------------------------------------
-- P1.2 Token hook and session cut-off
-- ---------------------------------------------------------------------------

create function public.custom_access_token_hook(event jsonb) returns jsonb
language plpgsql stable set search_path = ''
as $$
declare
  v_status public.account_status;
  v_valid_after timestamptz;
  v_session_started timestamptz;
begin
  select a.status, a.sessions_valid_after
    into v_status, v_valid_after
  from public.accounts a
  where a.id = (event ->> 'user_id')::uuid;

  if not found then
    return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'account_missing'));
  end if;

  if v_status = 'suspended' then
    return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'account_suspended'));
  end if;

  select s.created_at into v_session_started
  from auth.sessions s
  where s.id = (event -> 'claims' ->> 'session_id')::uuid;

  -- No row means the session is being created by this very request, which is after any cut-off.
  if v_session_started < v_valid_after then
    return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'session_revoked'));
  end if;

  return jsonb_build_object('claims', event -> 'claims');
end;
$$;

grant usage on schema public to supabase_auth_admin;
revoke execute on function public.custom_access_token_hook(jsonb) from public, anon, authenticated;
grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;
grant select on public.accounts to supabase_auth_admin;

create policy "Accounts: the auth service reads status" on public.accounts
  for select to supabase_auth_admin
  using (true);

create function public.account_sign_out_everywhere() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not private.account_is_active() then
    raise exception 'not_permitted' using errcode = '42501';
  end if;
  update public.accounts
     set sessions_valid_after = date_trunc('second', now()) + interval '1 second', updated_at = now()
   where id = (select auth.uid());
end;
$$;

revoke execute on function public.account_sign_out_everywhere() from public, anon;
grant execute on function public.account_sign_out_everywhere() to authenticated;

-- ---------------------------------------------------------------------------
-- P1.5 Lock the existing tables
-- ---------------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'campaigns', 'characters', 'sessions', 'encounters', 'notes', 'character_build_levels', 'character_items']
  loop
    execute format('drop policy %I on public.%I', 'Allow all access to ' || t, t);
    execute format('revoke all on public.%I from public, anon', t);
    execute format(
      'create policy %I on public.%I for all to authenticated
         using ((select private.account_is_active()))
         with check ((select private.account_is_active()))',
      'Active accounts use ' || t, t);
  end loop;
end;
$$;

-- Functions: nothing in the API schema is callable without signing in.
revoke execute on all functions in schema public from public, anon;
grant execute on function public.generate_slug(text, uuid), public.last_activity_at(public.campaigns) to authenticated;

drop policy "character-portraits: public select" on storage.objects;
drop policy "character-portraits: public insert" on storage.objects;
drop policy "character-portraits: public update" on storage.objects;
drop policy "character-portraits: public delete" on storage.objects;

create policy "character-portraits: active accounts read" on storage.objects
  for select to authenticated
  using (bucket_id = 'character-portraits' and (select private.account_is_active()));
create policy "character-portraits: active accounts add" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'character-portraits' and (select private.account_is_active()));
create policy "character-portraits: active accounts replace" on storage.objects
  for update to authenticated
  using (bucket_id = 'character-portraits' and (select private.account_is_active()))
  with check (bucket_id = 'character-portraits' and (select private.account_is_active()));
create policy "character-portraits: active accounts remove" on storage.objects
  for delete to authenticated
  using (bucket_id = 'character-portraits' and (select private.account_is_active()));

alter table public.campaigns
  add column created_by uuid references public.accounts (id) on delete set null,
  add column owner_id uuid references public.accounts (id) on delete set null;
create index campaigns_owner_id_idx on public.campaigns (owner_id);

create function private.pin_campaign_ownership() returns trigger
language plpgsql set search_path = ''
as $$
begin
  -- Callers that arrive through the API cannot choose or change these columns.
  -- Database functions and the seed run as the owner and may.
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.created_by := (select auth.uid());
      new.owner_id := (select auth.uid());
    else
      new.created_by := old.created_by;
      new.owner_id := old.owner_id;
    end if;
  end if;
  return new;
end;
$$;

create trigger campaigns_pin_ownership
  before insert or update on public.campaigns
  for each row execute function private.pin_campaign_ownership();

-- ---------------------------------------------------------------------------
-- P1.9 Staff actions (two of them, as the pattern)
-- ---------------------------------------------------------------------------

create function private.require_permission(p_permission public.staff_permission) returns void
language plpgsql stable set search_path = ''
as $$
begin
  if not private.has_permission(p_permission) then
    raise exception 'not_permitted' using errcode = '42501';
  end if;
end;
$$;

create function private.record_audit(
  p_action text, p_target uuid, p_before jsonb, p_after jsonb, p_reason text
) returns void
language sql security definer set search_path = ''
as $$
  insert into public.audit_log (actor_id, action, target_account_id, before, after, reason, ip)
  values (
    (select auth.uid()), p_action, p_target, p_before, p_after, nullif(btrim(p_reason), ''),
    nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for'
  );
$$;

create function private.assert_admin_remains(p_excluding uuid) returns void
language plpgsql set search_path = ''
as $$
begin
  -- One lock for every action that could remove the last admin, so two cannot both pass.
  perform pg_advisory_xact_lock(hashtextextended('staff:admin-floor', 0));
  if not exists (
    select 1
    from public.staff_members s
    join public.accounts a on a.id = s.account_id
    where s.role = 'admin' and s.status = 'active' and a.status = 'active'
      and s.account_id <> p_excluding
  ) then
    raise exception 'last_admin' using errcode = 'P0001';
  end if;
end;
$$;

create function public.staff_suspend_customer(p_account_id uuid, p_reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_before public.accounts%rowtype;
begin
  perform private.require_permission('customers.suspend');

  if nullif(btrim(p_reason), '') is null then
    raise exception 'reason_required' using errcode = 'P0001';
  end if;
  if p_account_id = (select auth.uid()) then
    raise exception 'self_action_forbidden' using errcode = 'P0001';
  end if;

  select * into v_before from public.accounts where id = p_account_id for update;
  -- An account that holds a staff role does not exist as far as customer service is concerned.
  if not found or (private.is_staff(p_account_id) and not private.has_permission('staff.read')) then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  if v_before.status = 'suspended' then
    raise exception 'invalid_transition' using errcode = 'P0001';
  end if;
  if private.is_staff(p_account_id) then
    perform private.assert_admin_remains(p_account_id);
  end if;

  update public.accounts
     set status = 'suspended',
         sessions_valid_after = date_trunc('second', now()) + interval '1 second',
         updated_at = now()
   where id = p_account_id;

  perform private.record_audit(
    'customer.suspend', p_account_id,
    jsonb_build_object('status', v_before.status), jsonb_build_object('status', 'suspended'), p_reason);
end;
$$;

create function public.staff_accept_invite() returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_row public.staff_members%rowtype;
begin
  if not private.account_is_active() then
    raise exception 'not_permitted' using errcode = '42501';
  end if;

  select * into v_row from public.staff_members where account_id = (select auth.uid()) for update;
  if not found or v_row.status <> 'invited' then
    raise exception 'invalid_transition' using errcode = 'P0001';
  end if;
  if v_row.invited_at < now() - interval '7 days' then
    raise exception 'invite_expired' using errcode = 'P0001';
  end if;
  if not private.second_factor_is_fresh() then
    raise exception 'second_factor_required' using errcode = '42501';
  end if;

  update public.staff_members
     set status = 'active', accepted_at = now(), status_changed_at = now()
   where account_id = v_row.account_id;

  perform private.record_audit(
    'staff.accept_invite', v_row.account_id,
    jsonb_build_object('status', 'invited'), jsonb_build_object('status', 'active'), null);
end;
$$;

create function public.bootstrap_first_admin(p_email text) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('staff:admin-floor', 0));
  if exists (select 1 from public.staff_members) then
    raise exception 'already_bootstrapped' using errcode = 'P0001';
  end if;
  select id into v_id from public.accounts where lower(email) = lower(btrim(p_email));
  if not found then
    raise exception 'not_found' using errcode = 'P0001';
  end if;
  insert into public.staff_members (account_id, role, status) values (v_id, 'admin', 'invited');
  insert into public.audit_log (actor_id, action, target_account_id, after)
  values (null, 'system.bootstrap_first_admin', v_id, jsonb_build_object('role', 'admin', 'status', 'invited'));
  return v_id;
end;
$$;

revoke execute on all functions in schema private from public;
revoke execute on function
  public.staff_suspend_customer(uuid, text),
  public.staff_accept_invite(),
  public.bootstrap_first_admin(text)
from public, anon, authenticated;
grant execute on function public.staff_suspend_customer(uuid, text), public.staff_accept_invite() to authenticated;
grant execute on function public.bootstrap_first_admin(text) to service_role;
```

## Appendix B: database test helpers

```sql
-- supabase/tests/000_helpers_test.sql (P0.3). Local and CI databases only; never part of a migration.

create extension if not exists pgtap with schema extensions;

create schema tests;
grant usage on schema tests to anon, authenticated, supabase_auth_admin;

create function tests.account_id(p_email text) returns uuid
language sql stable security definer set search_path = ''
as $$ select id from auth.users where email = p_email $$;

create function tests.create_account(p_email text, p_display_name text default null) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid := gen_random_uuid();
begin
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
  values (v_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', p_email,
          case when p_display_name is null then '{}'::jsonb
               else jsonb_build_object('display_name', p_display_name) end);
  return v_id;
end;
$$;

create function tests.make_staff(
  p_email text, p_role public.staff_role, p_status public.staff_status default 'active', p_exempt boolean default false
) returns void
language sql security definer set search_path = ''
as $$
  insert into public.staff_members (account_id, role, status, second_factor_exempt)
  values (tests.account_id(p_email), p_role, p_status, p_exempt);
$$;

-- Become a signed-in caller. p_totp_age null means the second factor was never passed.
create function tests.sign_in(
  p_email text, p_aal text default 'aal1', p_totp_age interval default null, p_iat timestamptz default now()
) returns void
language plpgsql
as $$
declare
  v_id uuid := tests.account_id(p_email);
  v_amr jsonb := jsonb_build_array(
    jsonb_build_object('method', 'password', 'timestamp', floor(extract(epoch from p_iat))::bigint));
begin
  if v_id is null then
    raise exception 'tests.sign_in: no account for %', p_email;
  end if;
  if p_totp_age is not null then
    v_amr := jsonb_build_array(
      jsonb_build_object('method', 'totp', 'timestamp', floor(extract(epoch from now() - p_totp_age))::bigint)) || v_amr;
  end if;
  perform set_config('request.jwt.claim.sub', v_id::text, true);
  perform set_config('request.jwt.claims', jsonb_build_object(
    'sub', v_id, 'role', 'authenticated', 'aal', p_aal, 'amr', v_amr,
    'iat', floor(extract(epoch from p_iat))::bigint, 'session_id', gen_random_uuid())::text, true);
  perform set_config('role', 'authenticated', true);
end;
$$;

create function tests.sign_out() returns void
language plpgsql
as $$
begin
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '', true);
  perform set_config('role', 'anon', true);
end;
$$;

grant execute on all functions in schema tests to anon, authenticated, supabase_auth_admin;
```
