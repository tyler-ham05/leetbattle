# Sprint 2 – Submission Grading, Account Verification, Shared Lobby

**End date:** November 4, 2026

---

## Code Submission

> As a user, I want to be able to submit my code to a judge so I can get feedback on my work.

### Task 1: Add a Run button {1-2 hours}

- Create a Run button that triggers a backend script, which takes the code from the Monaco editor and parses it through an API endpoint.

### Task 2: Migrate the database to GCP Cloud SQL {1-2 hours to implement, longer for the transfer}

- Move the database to Cloud SQL, Google's managed SQL database.

### Task 3: Develop the code execution pipeline

#### 3a: Set up test cases {3-4 hours}

#### 3b: Decide the architecture for asynchronous code execution through testing {1 sprint day}

- Is asynchronous execution or multithreading absolutely necessary?
- What is a reasonable worker pool for *n* users on the service?
- How much scalability do we want on the platform, given how much time we have for the project?

#### 3c: Build a safe environment for code to run in {4-5 hours}

- Likely approach: inject the code and the test case input into a function, and enforce strict boolean typing so that any asynchronous code execution is mitigated.
- Also ban certain libraries, such as `requests`, just in case.

---

## Authentication

> As a user, I want to log in and log out so I can access my account securely and have access to all my game data.

### Task 1: Decide whether to use a service to handle security {4-5 hours}

Options:
- Firebase
- Identity Platform (usually aimed at enterprises)
- Our own auth service

---

## Join Lobby

> As a user, I want to join or leave a pre-existing six-player lobby and see its current player count, so I can take part in a match.

### Task 1: Implement a single static lobby {1-2 days}

Open questions:
- Use a websocket for the lobby and keep it open throughout the game?
- Or host the lobby differently and open a separate websocket for the match?

### Task 2: Implement team joining

- Show two columns. Players pick the column for the team they want to join.
