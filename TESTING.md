# Integration verification

Performed in an isolated development session:
- Installed the dependencies from the provided lockfile and checked JavaScript syntax for every source file.
- Ran 41 HTTP assertions through the actual Express route handlers, Mongoose schemas, bcrypt and JWT with a temporary in-memory persistence adapter. Covered registration, duplicate/wrong credentials, protected routes, report creation, search, matching, custody updates, unauthorized modifications, claims, rejection, pickup scheduling, chat permissions, messaging, and completed handover.
- Ran Chromium UI tests with two separate browser sessions (desktop and phone width) through registration, session restoration, empty initial records, found report and photo, custody update, lost report, dashboard matches, filters, search, verification answer, receipt of pickup request, acceptance, scheduling, messaging both directions, completion, and logout/login. Tested desktop/phone-width overflow and observed no browser JavaScript exceptions in that workflow.

Limit: MongoDB binaries could not start in the execution environment. The persistence adapter was test-only and is not included or used by the application. Real MongoDB persistence, index creation, and restart behavior must be verified on the local Windows machine. The project includes an automated smoke test for that purpose.

## Final real-database check
With MongoDB running, from the backend directory run `npm.cmd ci` and `npm.cmd test`. That test uses its own uniquely named temporary MongoDB database and never seeds the normal application database. Then run `node server.js` and try the two-account workflow described in README.md.
