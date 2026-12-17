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

Keep React presentation, Express behavior, and MongoDB persistence separate. The browser uses the shared API client with relative `/api` paths; the API owns validation and business rules, and Mongoose models own persisted document shape and required fields. Preserve the configured ports and do not add authentication in this exercise.

- Presentation tier decision: Implement each capability in its route-level UI, using the shared API client. All four pages expose accessible loading, meaningful empty, and accessible error states.
- Logic tier decision: Keep endpoint behavior in Express routes/services. Validate request shape, identifier format, and referenced-record existence before writes; return deliberate 4xx responses for invalid or unknown resources rather than leaking cast errors as 500s.
- Data tier decision: Define required fields, references, and safe defaults in Mongoose schemas. Seed representative fixtures idempotently, updating only the seed-owned records and preserving unrelated data.
- Activity tracking approach: Accept only `userId`, `teamId`, `type`, and positive `minutes`; resolve both references, store them as `user` and `team`, compute points as one point per minute on the server, and set `occurredAt` on creation.
- Team management approach: Require a non-empty name, preserve the submitted name and mascot, default members to an empty array, and keep team membership references consistent when members are supplied.
- Leaderboard approach: Sum persisted activity points per team, sort by total descending, and assign 1-based ranks in the response.
- Workout suggestions approach: Find the user by email, use their fitness goal and recent activity to select matching workout focuses, and include a human-readable reason for the first suggestion. Return a deliberate 4xx when the user does not exist.

## Test plan

Run the focused contract suites after changes in their tier, then run both builds before considering the implementation complete. Baseline results recorded before implementation:

- Data tier — `npm run test:data --prefix octofit-tracker/backend`: **4 failed, 1 passed**. Failures cover required User identity/goals, Team name/mascot, Activity fields, and Workout focus/duration/difficulty. The idempotent seed test passed.
- API — `npm run test:api --prefix octofit-tracker/backend`: **4 failed**. Empty activity/team requests returned 501 instead of 400; leaderboard returned no entries instead of the expected point totals and ranks; Mona's suggestion did not match her endurance goal/recent run. These indicate missing or incorrect endpoint validation/business behavior.
- Presentation — `npm test --prefix octofit-tracker/frontend`: **15 failed**. Data rendering and the workout request fail, as do loading, empty-state, and accessible error-state checks on all four routes. These indicate incomplete route UI/API integration and request-state handling.
- Backend build — `npm run build --prefix octofit-tracker/backend`: **not run**. Run to catch backend TypeScript errors after implementation.
- Frontend build — `npm run build --prefix octofit-tracker/frontend`: **not run**. Run to catch frontend TypeScript and Vite build errors after implementation.
