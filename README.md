[Deployment and submission guide](DEPLOY.md)

# WorkBridge

Signed-in accounts use FastAPI for profiles, listings, applications, agreements, work review, community events and booking records.
Guest views, sample tutor calendars, volunteer listings and student services are demonstrations.
Payment states are simulations only. No funds are collected, held or transferred.

## Testing multiple roles locally

With the frontend running on localhost:3000, launch a separate demo API from the backend folder.

```powershell
.\.venv\Scripts\python.exe demo.py
```

The server binds to 127.0.0.1:8001. On first launch it creates five password-protected accounts,
an example job and two ignored SQLite files. The generated WorkBridge-demo-logins.txt is in the
parent of the repository. Keep it private. Demo sessions expire after eight hours or a server restart.
Open [demo sign-in](http://localhost:3000/demo) in separate tabs for each participant.
The tabs share the demo database. Each tab keeps its own session. Use fictional information.

1. As Student or Contributor, apply to the example job. As Employer, approve the application.
2. Open Work as the applicant, accept the listed terms and submit notes or a link. The employer
   can request revisions or approve with feedback. Completed work appears in Skill Passport.
3. In Academic, open a tutor and reserve a time. The demo Tutor manages every sample calendar.
   Refresh Session bookings to review requests. Outside the local sandbox, sample bookings are
   automatically confirmed simulations and do not contact a person.
4. As Organizer, publish a community event. Register in another tab, then refresh the organizer list.

## Local setup on Windows

Use Node 24 and Python 3.14 (tested). From the repository root run the frontend in one terminal.

```powershell
npm.cmd ci
npm.cmd run dev
```

In a second PowerShell terminal, set up the backend once.

```powershell
Set-Location backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m alembic upgrade head
```

Start the API from the backend directory.

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Open [Swagger UI](http://127.0.0.1:8000/docs) or [the frontend](http://localhost:3000).
The default database is backend/workbridge.db. No keys are required.

| GET endpoint | Result |
| --- | --- |
| /api/v1/health | Process status and simulated payment mode |
| /api/v1/ready | Checks database connectivity and expected columns. Returns 503 when unavailable |
| /api/v1/skills | Alphabetical list of skills, initially empty |

## Database and tests

Run these commands from backend. Tests use temporary SQLite databases.

```powershell
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m alembic check
```

For a fresh Supabase development project, copy backend/.env.example to backend/.env.
Set DATABASE_URL to the PostgreSQL session pooler connection string from the project Connect panel.
URL-encode the password and require TLS. Keep this file private and never expose the database URL in frontend variables.
Run the upgrade command above again, restart the API and check /api/v1/ready.
Changing the connection does not copy local data. The initial migration enables PostgreSQL row-level security
without public policies. Run migrations as the database owner. FastAPI verifies each bearer token with Supabase Auth and scopes profile access to the authenticated user.

Profiles use the future Supabase Auth UUID. A profile may have multiple roles.
Availability uses Monday = 0 through Sunday = 6 with local minutes since midnight and a time zone per interval.

## Account setup

In backend/.env set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY from the same project as DATABASE_URL.
Use only the sb_publishable_ key. The API serves these two public values to the browser.
Keep the session pooler password private. Never use a service key here.
Set the Supabase Auth site URL to http://localhost:3000 and allow http://localhost:3000/account
as a redirect. For Google, register the callback URL shown by the Supabase Google provider
in Google Cloud and enter the OAuth client ID and secret in Supabase only.

Run the migration and start both servers as above. Open http://localhost:3000/account.
Sign up, confirm your email, sign in and save your profile. Reload to verify persistence.
GET and PUT /api/v1/me use the signed-in identity. PUT replaces the entire profile,
including roles, skills and weekly slots. Roles describe interests and grant no admin access.
NEXT_PUBLIC_API_URL defaults to http://127.0.0.1:8000/api/v1.

## Volunteering and services

Run migrations through 06_offers before starting the API. Use separate localhost demo tabs for each role.

- In Events → Volunteering, choose Paid or Free. An organizer can publish shifts. Students and contributors can open More details and apply.
- In Services → Book a service, send a provider your brief and preferred deadline. Students, contributors and tutors can publish services.
- In Services → Find work, students and contributors can apply to briefs from employers and organizers.
- In Requests, check Sent or Received. Owners accept or decline requests and mark accepted work complete. Senders can cancel pending or accepted requests.

For the local demo, the organizer manages sample shifts, the contributor manages sample service bookings and the employer manages sample briefs. Outside the demo, sample requests are accepted automatically. Member listings use the actual owner's account. Payments are simulated.

## Phase 5

The regular and local demo workspaces have separate identities and databases. Open /demo#events and sign in to check demo registrations. Publishing in one workspace never copies an event or attendee list into the other. Upcoming events use the India calendar date.

Work agreements support private messages and disputes before completion. Either participant can pause the agreement with a dispute. The initiator records a resolution to resume work. There is no external arbitration or money transfer.

The local draft tool uses templates and extracts explicit hours, INR amounts, work mode, weekdays and ISO dates. Employers should review all fields. WorkFit uses declared weekly capacity minus the estimated hours of active, revision and submitted assignments. It estimates deadline feasibility for YYYY-MM-DD dates and uses a one-week horizon for free text.

Run node --test workfit.test.mjs on Node 24 for the matching and draft tests. Run pytest in backend with WORKBRIDGE_LOCAL_DEMO=1 for isolated API tests.
