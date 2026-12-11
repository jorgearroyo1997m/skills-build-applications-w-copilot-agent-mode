# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Keep React components focused on rendering and fetch orchestration. Use the shared API client for relative `/api` requests, and handle loading, empty, error, and success states accessibly in each routed capability view.
- Logic tier decision: Keep Express routes thin and place Mongoose queries and validation in `octofit-tracker/backend/src/services/octofitService.ts`. Convert invalid request and reference data into deliberate `4xx` responses while preserving the existing JSON response shapes.
- Data tier decision: Define required fields and defaults on the Mongoose models, then keep persistence and seed behavior idempotent in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts`.
- Activity tracking approach: Validate `userId`, `teamId`, `type`, and `minutes` before creating an activity. Verify both ObjectIds and confirm that the referenced user and team exist, calculate positive points, and set `occurredAt` when the record is created.
- Team management approach: Require a team name and mascot, default `members` to an empty array, and validate every submitted member ObjectId while linking valid members by reference.
- Leaderboard approach: Aggregate activity points by team, sort descending, and assign a 1-based rank to every result. Return entries as `teamName`, `totalPoints`, and `rank`.
- Workout suggestions approach: Find the matching seeded user by email. Match the user's fitness goal or recent activity type to workout focus, rank useful suggestions first, and include a reason tied to that user's activity or goal. Return a deliberate `4xx` for an unknown email.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - **Failure meaning:** A model contract or seed fixture is incomplete. It currently reports 4 failures for missing required fields on `User`, `Team`, `Activity`, and `Workout`; the idempotent seed test passes.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - **Failure meaning:** A route or service behavior is missing or incorrect. It currently reports 4 failures: activity/team creation returns `501`, leaderboard results are empty, and workout suggestions are not personalized.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - **Failure meaning:** A routed view, API fetch, or accessible UI state is incomplete. It currently reports 15 failures because the capability components still show placeholder content instead of rendered data, loading states, empty states, and alerts.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - **Failure meaning:** TypeScript or project configuration does not compile in the backend.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - **Failure meaning:** Frontend TypeScript or the Vite production build does not compile.

Run the data, API, and frontend test commands before the builds. Implement the data tier first, API logic second, and presentation last; after each tier passes, run its build or test before advancing so failures remain isolated.
