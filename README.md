# FindMe – University Lost and Found
CS1445 Web Application Development

FindMe is an Arabic, responsive university lost-and-found website. It uses HTML, CSS, JavaScript, Node.js, Express, and MongoDB/Mongoose. The frontend is served by Express; no separate Live Server is needed. The project starts without hard-coded users, reports, matches, or requests.

## Run locally (Windows / PowerShell)

Prerequisites: Node.js 22+ or 24, npm, MongoDB Community Server running locally on port 27017.

From the project root:

```powershell
Get-Service MongoDB
cd backend
npm.cmd ci
node server.js
```

Open http://localhost:5000. Keep this terminal running. Open the site in your browser, register an account, and use a second account for the finder/requester demonstration. A fresh MongoDB database starts empty. The application never deletes an existing database or users' records.

Optional: copy `backend/.env.example` to `backend/.env` and set a private JWT secret (for example, generate it with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`). Never commit `.env`. Without a configured secret, a new random secret is generated at server startup; existing sessions require login after a restart, but saved accounts and reports remain in MongoDB.

## User workflow

1. Register or log in. The session remains active when refreshing or opening report pages in the same tab.
2. A student creates a lost report; another student creates a found report, choosing whether it is held, with security, or left at its location. A held item requires a private identifying question. Optional JPG, PNG, or WebP photos are limited to 1 MB.
3. The dashboard loads the student's own reports and suggested matches. Search by item name displays open found reports; matching uses category (40), location (35), and date within seven days (25). Matches scoring at least 40 appear with their reasons; a score is a heuristic, not proof of ownership.
4. For an item held by a finder, the other student can answer the verification question and request pickup. For items left in place or handed to security, the detail page displays the current/last location instead.
5. The finder opens her found report, selects **مراجعة طلبات الاستلام**, reads the answer, accepts or rejects, and sets a future pickup date and place. The requester opens **طلباتي** or uses **تحديث البيانات** to see the decision and arrangement.
6. Approved users can communicate privately using the conversation link on the request card or review screen. The conversation refreshes every five seconds and retains the latest 200 messages.
7. Finder confirms handover. The report is marked delivered; the request is marked completed. The owner can close her lost report separately. 

## Automated API smoke test

With local MongoDB running, open a terminal in `backend` and run:

```powershell
npm.cmd test
```

The test launches a separate test server on a free port, creates accounts and records in a uniquely named `findme_smoke_...` database, exercises the real API routes including authorization, and deletes only that temporary database afterward. It does not alter `findme_db`. No demo data is seeded into the application.

## Project structure

- `frontend/index.html`, `frontend/app.js`, `frontend/styles.css`: accounts, dashboard, search, reports and requests.
- `frontend/pages/`, `frontend/js/`, `frontend/css/`: lost/found forms, item details, pickup, review, conversation and shared API/session utilities.
- `backend/server.js`: Express server and static frontend.
- `backend/routes/`, `backend/models/`, `backend/middleware/`: authentication, report/search/matching/claim APIs and MongoDB models.
- `backend/tests/smoke.js`: isolated automated API smoke test.

API endpoints retain the original route prefixes: `/api/auth`, `/api/reports`, `/api/search`, `/api/matching`, `/api/claims`.

This is a local course-project demonstration; university-wide deployment would require HTTPS, production secret management, security review, and hosting.
