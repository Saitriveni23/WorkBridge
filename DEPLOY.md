# Submit WorkBridge on Render

Deploy branch `nikki` from [Saitriveni23/WorkBridge](https://github.com/Saitriveni23/WorkBridge/tree/nikki). This branch runs Next.js and FastAPI in a single container. The browser calls /api/v1 on the same origin. FastAPI listens on the loopback interface. Existing Supabase Auth and PostgreSQL store member accounts and records.

1. Open [Render](https://dashboard.render.com/), sign in with GitHub and grant access to this repository. Choose **New → Blueprint**, select the repo, choose branch **nikki** and use **render.yaml**. If the branch selector is unavailable use **New → Web Service** with branch **nikki**, repository root, Docker runtime, Free plan and health check path `/api/v1/ready`.
2. Enter the three values below in Render's environment settings. Do not commit values to Git or share them in screenshots. Keep the defaults for PORT and the Next API path. Leave WORKBRIDGE_LOCAL_DEMO unset.
3. Confirm the free plan and deploy. Startup runs `alembic upgrade head` against the selected database and then starts the API and web server. Use the existing migrated database. If the database is different, verify it is the intended target before deploying.
4. Copy your actual HTTPS service origin. In Supabase → Authentication → URL Configuration set Site URL to that origin and add the origin followed by `/account` to Redirect URLs. Keep the localhost redirect for development. The Google OAuth callback remains the Supabase callback. When Google is in testing mode, add the judges to its test users or arrange another login method.
5. Verify `/api/v1/ready` returns ready. Open the root in a private window, sign in, confirm your profile, and test one organizer and one student in separate browser profiles. Submit the **root HTTPS URL** and the **nikki branch link**. Free services may sleep, so open the site before judging.

| Render key | Value |
|---|---|
| DATABASE_URL | Supabase Connect → Session pooler PostgreSQL URI with the database password URL-encoded |
| SUPABASE_URL | Project URL such as https://PROJECT.supabase.co |
| SUPABASE_PUBLISHABLE_KEY | Publishable key starting with sb_publishable_ |

The local five demo logins and their SQLite events stay on localhost. Hosted users sign in with Supabase. Create separate test member identities in Supabase for a hosted multi-role presentation. Never send the database password or service role key to judges. Payments and sample listings are simulated.

## Local regression run

Use Node 24, Chrome and the Python environment under backend/.venv. Run `npm ci`, `npm run build`, then `node browser-test.mjs`. This creates isolated fixtures under the ignored .qa directory and uses ports 3010 and 8011. With the ordinary local app and demo API running, `node browser-test.mjs --existing` checks the five existing logins without posting anything.
