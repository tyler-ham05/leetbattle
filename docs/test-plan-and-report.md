# Test Plan and Report

**Product name:** LeetBattle
**Date:** December 1, 2026

---

## Testing approach

LeetBattle is tested in two ways: automated tests for every component, and manual API scenarios for the core login and code-submission flows.

### Automated tests

- **Test-driven development.** Every change follows *failing test first → implement → verify*. A team member writes the expected behaviour as pseudocode first, in a `*-pseudo.md` file next to the tests. That pseudocode is turned into commented tests, which are run to confirm they fail before any implementation is written. Bugs are reproduced with a failing test before they are fixed.
- **One expectation per test.** Each test has exactly one `expect`, so a failure points to a single behaviour.
- **Frameworks.** Every component uses **vitest**. The services also use **supertest** to call their Express routes over HTTP.
- **Database.** Service tests run against a real PostgreSQL test database, started in Docker by `npm run test`.
- **Isolation.** Frontend tests never call the backend services.
- **Running the tests.** `npm run test` from the project root runs every suite in turn: AuthService, CodeService, LobbyService, GameService, QueueService, then the frontend. Each component can also be tested alone, e.g. `cd service/AuthService && npm test`.
- **Continuous integration.** A GitHub Actions workflow (`.github/workflows/test.yml`) runs on every push and pull request to `main`. For each component it installs dependencies, runs the linter and the duplicate-code check (jscpd), then runs the test suite.

### Where the tests are

| Component | Test files | Pseudocode specs |
|---|---|---|
| Frontend | 85 | `frontend/test/*-pseudo.md` |
| AuthService | 10 | `service/AuthService/test/*-pseudo.md` |
| CodeService | 4 | `service/CodeService/test/*-pseudo.md` |
| GameService | 7 | `service/GameService/test/*-pseudo.md` |
| LobbyService | 5 | `service/LobbyService/test/*-pseudo.md` |
| QueueService | 9 | `service/QueueService/test/*-pseudo.md` |

### Manual scenarios

The scenarios below exercise AuthService and CodeService directly over HTTP.

---

## User stories under test

- **User Story 1:** As a registered user, I want to log in through AuthService's REST API so that I can get a session token and use protected features of the system.
- **User Story 2:** As a logged-in user, I want to submit my source code for a problem to CodeService so that it is run against the problem's test cases and given a verdict.

**Architecture note:** There is no API gateway or `/api/v1` prefix. AuthService and CodeService are separate Express services, each with its own base URL (default ports 4002 and 4001). Accounts are identified by email, not username; there is no username field anywhere in the schema. CodeService does not check authentication on any route, so a submission does not require a token.

---

## Scenario 1: Log in with AuthService (User Story 1)

**Precondition:** An account exists with email `lwerner@example.com` and password `LLWPass9!!`. Create it first with `POST /signup`: the database is not seeded with any login-ready user. AuthService requires passwords of at least 8 characters.

**1. Log in with valid credentials.**

```http
POST http://localhost:4002/login
Content-Type: application/json

{
  "email": "lwerner@example.com",
  "password": "LLWPass9!!"
}
```

Expected: `200 OK`

```json
{
  "user": {
    "id": "<uuid>",
    "email": "lwerner@example.com",
    "emailVerified": false,
    "name": null,
    "displayName": "lwerner",
    "icon": "...",
    "description": "",
    "picture": null,
    "createdAt": "...",
    "rating": 50,
    "league": "Bronze I",
    "leagueMin": 1,
    "nextLeague": "...",
    "wins": 0,
    "losses": 0,
    "draws": 0,
    "recentMatches": []
  },
  "token": "<JWE compact string>"
}
```

There is no `tokenType`, `expiresIn` or top-level `username` field. The token is an encrypted JWE (via jose), not a signed JWT. New accounts start at a rating of 50.

**2. Log in with the wrong password.**

```http
POST http://localhost:4002/login
Content-Type: application/json

{
  "email": "lwerner@example.com",
  "password": "WrongPass1"
}
```

Expected: `401 Unauthorized`

```json
{ "error": "invalid email or password" }
```

**3. Call a protected endpoint with the token from step 1.**

```http
GET http://localhost:4002/me
Authorization: Bearer <token from step 1>
```

Expected: `200 OK` with `{ "user": { "email": "lwerner@example.com", ... } }`. The user is nested under a `user` key, not returned flat.

**4. Call `/me` with no `Authorization` header.**

Expected: `401 Unauthorized`, `{ "error": "not authenticated" }`.

---

## Scenario 2: Submit code to CodeService and get a verdict (User Story 2)

**Precondition:** Problem `questionId = 1` ("Two Sum": return the indices of the two numbers in `nums` that add up to `target`) exists with 3 test cases, seeded from `service/CodeService/sql/data.sql`. No token or `Authorization` header is needed.

**1. Submit a correct solution.**

```http
POST http://localhost:4001/solution/1
Content-Type: application/json

{
  "code": "class Solution:\n    def twoSum(self, nums: List[int], target: int) -> List[int]:\n        seen = {}\n        for i, num in enumerate(nums):\n            complement = target - num\n            if complement in seen:\n                return [seen[complement], i]\n            seen[num] = i\n        return []"
}
```

The code runs synchronously within the HTTP request, in a sandboxed `python3` process with a 5-second timeout per case. There is no queue, no `submissionId` and no polling.

Expected: `200 OK`

```json
{
  "verdict": "Accepted",
  "passed": 3,
  "total": 3,
  "case": null,
  "expected": null,
  "response": null,
  "cases": [
    { "verdict": "Accepted", "stdout": "", "stderr": "" },
    { "verdict": "Accepted", "stdout": "", "stderr": "" },
    { "verdict": "Accepted", "stdout": "", "stderr": "" }
  ]
}
```

**2. Submit an incorrect solution that always returns an empty list.**

```json
{ "code": "class Solution:\n    def twoSum(self, nums, target):\n        return []" }
```

Expected: `200 OK`. A wrong answer is still a successful request, not an error status.

```json
{
  "verdict": "Wrong Answer",
  "passed": 0,
  "total": 3,
  "case": "nums = [2,7,11,15], target = 9",
  "expected": "[0,1]",
  "response": "[]",
  "cases": [
    { "verdict": "Wrong Answer", "stdout": "", "stderr": "" }
  ]
}
```

A submission stops at the first failing case, so `cases` has only one entry. The run endpoint, `POST /solution`, always runs every case.

**3. Submit with no request body.**

Expected: `400 Bad Request`

```json
{ "message": "code is required", "status": 400 }
```

CodeService's error shape is `{ message, errors, status }`, not `{ error: "..." }`. `errors` is left out of the response when it is empty.

**4. Submit valid code for a question that doesn't exist** (e.g. `questionId = 999999999999`).

Expected: `404 Not Found`, `{ "message": "problem not found", ... }`.

---

## Results

### Manual scenarios

All steps in Scenarios 1 and 2 produced the expected responses. The verdicts CodeService produces are `Accepted`, `Wrong Answer`, `Runtime Error`, `Time Limit Exceeded` and `Output Limit Exceeded`, never the uppercase or underscore forms (`ACCEPTED`, `WRONG_ANSWER`) from the original plan.

### Automated test run

Run on December 8, 2026 on `main` (commit `a50a932`), with each component's suite run through `npm run test-<component>`.

| Component | Test files | Tests passed | Tests failed |
|---|---|---|---|
| AuthService | 10 | 216 | 0 |
| CodeService | 4 | 41 | 0 |
| LobbyService | 5 | 118 | 0 |
| GameService | 7 | 243 | 0 |
| QueueService | 9 | 172 | 0 |
| Frontend | 85 | 1,654 | 0 |
| **Total** | **120** | **2,444** | **0** |
