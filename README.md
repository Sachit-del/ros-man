# Roster Management

Roster Management is a browser-based roster administration application for teams, pods, brands, operational processes, shift exceptions, and monthly coverage review. It starts with an empty Firestore workspace and does not create records automatically.

## Requirements

- Node.js 20.19 or later
- npm
- A Firebase project named `rooster-tangent`
- Firebase Authentication with Google and Email/Password providers enabled
- Cloud Firestore with the rules in `firestore.rules` deployed

## Local setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and set the Firebase web app configuration values for `rooster-tangent`.
3. Configure `sachitmohite6@gmail.com` as the primary administrator and `admin@gmail.com` with UID `krfw19HBNtY5BkhUiBnQaASCqkm2` as the basic editor. Verify each account's email address before signing in. Set credentials directly in Firebase Authentication; do not store passwords in this repository.
4. Deploy `firestore.rules` with `firebase deploy --only firestore:rules --project rooster-tangent`.
5. Start the development server with `npm run dev`.

Open the local address printed by Vite, normally `http://localhost:5173`. Firebase Authentication does not treat `127.0.0.1` as the same authorized domain as `localhost`; use `localhost` for local Google Sign-In. Add each deployed hostname to Firebase Console under Authentication, Settings, and Authorized domains.

The Firebase web API key identifies the web application and is not an authorization mechanism. Firestore rules and Firebase Authentication enforce access. Never put service-account credentials or private keys in a `VITE_` variable.

## Authentication and data access

The primary administrator signs in with Google or verified Email/Password using `sachitmohite6@gmail.com`; this account may also be added as an employee and assigned to roster allocations while retaining full administrator access. The basic-editor role requires both the verified `admin@gmail.com` email and Firebase UID `krfw19HBNtY5BkhUiBnQaASCqkm2`; it can view the workspace and create or update employees, brands, pods, processes, and allocations. It may also be assigned as an employee while retaining basic-editor permissions. It cannot delete records, modify holidays, leave, comp-offs, or shift overrides, assign disruption coverage, import data, or clear the workspace. Any verified Google account can view the full roster, including employee records, allocations, leave, compensatory-off records, and shift overrides, but cannot modify roster data. Email/Password employee accounts must use a verified email that exactly matches an employee record and can read only their own roster data.

Firestore rules independently require an authenticated, verified user. Verified Google-provider accounts can read all roster collections, while only the primary administrator and basic editor can manage records; other verified Email/Password accounts require a matching employee assignment and are limited to that employee's data. A separate `employeeAccess` document maps each employee email to its employee record. The administrator and editor save employee records and their matching access mapping atomically; both roles also synchronize mappings for existing employee records when opening the workspace. Editor mapping changes are constrained to existing employee records with the same email. Before opening a roster listener, the browser refreshes the Firebase ID token and verifies its email and `email_verified` claims. Roster entities are stored in Firestore collections, and shift overrides are stored as individual documents. No roster records are stored in browser local storage. If Firestore reports `Missing or insufficient permissions`, confirm the signed-in account and its role, and deploy the rules to `rooster-tangent`.

## Empty workspace and records

The first successful sign-in with an empty database displays zero employees, pods, brands, processes, allocations, holidays, leaves, and shift overrides. Use Entity Management to create records, or export/import a versioned JSON workspace file. Imports validate the complete structure, are limited to 450 records, and replace documents with matching IDs without deleting other records. There is no direct administrator bypass.

Roster matrices retain a fixed identifying column and scroll horizontally for dates. On narrow screens, controls wrap and tables remain within their scroll containers. There is no fixed maximum employee count in the client model; performance should be measured against the deployment's expected data volume.

## Commands

```powershell
npm install
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

The project is written in JavaScript and JSX. `npm run typecheck` validates JavaScript project configuration and module resolution with TypeScript's JavaScript input support; it does not claim that the source is TypeScript.

## Deployment

Deploy `firestore.rules` to Firebase before publishing the web application. For Vercel, configure the Firebase web app environment variables in the deployment settings and deploy with the Vercel CLI. `vercel.json` supplies the SPA rewrite and response security headers. Do not deploy a local `.env` file.

## Tell Us How You Think

### 1. How are employees, brands, processes, pods, and their relationships modeled?

Firestore stores each entity type in its own collection. Employees and brands reference pods by ID, pods reference leads by employee ID, and allocations connect employees and brands with one or more process IDs. A brand stores its operating calendar, staffing minimums, and required process IDs. These relationships are editable records.

### 2. How is a monthly roster generated and validated?

The roster engine expands the requested month into dated shifts, resolves overrides, leave, compensatory off, holidays, operating calendars, and employee weekly-off preferences, then calculates brand and process staffing. It reports staffing gaps, uncovered required processes, consecutive-work warnings, and leave/comp-off conflicts.

### 3. How does the system represent brands with one or multiple allocated employees?

Brand coverage is calculated from all active employee allocations for that brand and date, plus valid coverage overrides. A brand with a single allocation can reach zero coverage when that employee is unavailable. Brands with multiple allocations can retain partial coverage. Allocation count is based on actual records; the application does not impose a target percentage or create allocations automatically.

### 4. What happens when an allocated employee is unavailable?

The roster displays any resulting gap. Coverage recommendations exclude the absent employee, people with leave or compensatory-off status, people already scheduled for a shift, and people with an existing shift override. Only eligible candidates can be selected. The absence and cover overrides are committed to Firestore in one batch.

### 5. How are conflicting requirements or staffing shortages handled?

The engine reports gaps rather than silently changing the contract minimum or an employee's schedule. Administrators can inspect conflicts and make explicit shift or coverage changes. The system does not automatically approve leave, change client staffing requirements, or guarantee an optimal global schedule.

### 6. Which decisions are automated and which remain with an administrator?

The application automates calendar expansion, roster calculations, staffing checks, conflict reporting, candidate eligibility checks, and CSV export. Administrators create and maintain records, approve operational changes, and confirm backup assignments. The system does not make employment or approval decisions.

### 7. What would change if the number of employees and brands doubled?

The existing Firestore collection structure supports independently managed records and the interface supports horizontally scrollable roster matrices. Before scaling further, measure Firestore reads, browser recalculation time, and matrix rendering. If those measurements warrant it, add pagination or virtualization and move expensive schedule optimization to a tested backend service.

### 8. What would be the first improvement with another week of work?

Add a dry-run preview and an audit trail for imports, destructive clears, and coverage assignments. Add permission tests against the Firebase Emulator Suite before introducing further roles or access paths.
