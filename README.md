## Play LeetBattle!

**No setup or installation is required.** LeetBattle is hosted on Google Cloud Platform:

**https://leetbattle.cloud.run/**

Open the link, create an account and start playing.

---

## Running locally (optional)

Only needed if you want to run or develop LeetBattle on your own machine.

### Prerequisites

- **Node.js 20**
- **Docker** (Docker Desktop must be running), for the PostgreSQL database
- **Python 3**, available as `python3`, which CodeService uses to run submitted code

### 1. Configure the environment

Copy the example environment file to the repository root:

```bash
cp .env.example .env
```

Then fill in the two secrets in `.env`, generating each with:

```bash
openssl rand -hex 32
```

- `SECRET`: used to encrypt login tokens.
- `INTERNAL_API_KEY`: shared by AuthService and GameService. Without it, finished matches don't update ratings or match history.

The other values in `.env.example` work as they are.

### 2. Install dependencies

From the repository root:

```bash
npm install
```

This installs the root tools and then each service and the frontend.

### 3. Start everything

```bash
npm run start
```

This starts PostgreSQL in Docker (created and seeded with sample problems on the first run), then every service and the frontend together. Open **http://localhost:3000**.

| Component | Port |
|---|---|
| Frontend (Next.js) | 3000 |
| CodeService | 4001 |
| AuthService | 4002 |
| LobbyService | 4003 |
| GameService | 4004 |
| QueueService | 4005 |
| PostgreSQL | 5432 |

To stop the database container afterwards, run `npm run end-db`.

### 4. Run the tests

```bash
npm run test
```

This runs every service's test suite, then the frontend's. Docker must be running. See [scripts.md](scripts.md) for running one component's tests, and for dev scripts that fill lobbies with bots or start a match directly.

---

## Documentation

| Document | Location |
|---|---|
| Release summary | [docs/release-summary.md](docs/release-summary.md) |
| Release plan | [docs/release-plan-v2.md](docs/release-plan-v2.md) (original: [v1](docs/release-plan-v1.md)) |
| Test plan and report | [docs/test-plan-and-report.md](docs/test-plan-and-report.md) |
| Team working agreement | [docs/team-working-agreement.md](docs/team-working-agreement.md) |
| Definitions of Done | [user stories](docs/DoD-User-Stories.md), [sprint tasks](docs/DoD-Sprint-Tasks.md) |
| Coding standards | [docs/CodingStandards.md](docs/CodingStandards.md) |
| Sprint plans and reports | [Sprint 2](docs/sprint2/), [Sprint 3](docs/sprint3/), [Sprint 4](docs/sprint4/) |
| Task specs | [docs/tasks/](docs/tasks/) |
| Architecture | [frontend](docs/frontend/frontend.md), [services](docs/service/services.md) |
