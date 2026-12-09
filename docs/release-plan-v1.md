# Release Plan

**Product name:** LeetBattle
**Team name:** LeetBattle
**Release name:** LeetBattle MVP (v0.1)
**Release date:**
**Revision number:** 1
**Revision date:** October 22, 2026

> This is the original release plan. It was replaced by revision 2: [release-plan-v2.md](release-plan-v2.md).

---

## High-level goals

- **Browser-based coding.** Players should be able to access DSA problems, write solutions in an editor (initially Python 3), and submit the code for automated grading.
- **Team-based competition.** Six players should be able to join a lobby and form two teams of three. Both teams then work on three problems (on average, 1 Easy and 2 Medium), which are distributed among the team. Both teams share a time limit.
- **Team collaboration.** Players should be able to view the editor their teammate is on, and exchange comments during a match.
- **Match results.** The team with the most fully solved problems wins. Partial test-case progress decides ties.

---

## Sprints and user stories

### Sprint 1 – Basic Foundation: Problem-Solving Page

**End date:** October 21, 2026

- **Display Problem.** As a new user, I want to be able to access coding questions to improve my skills for interviews.
  - An API that can fetch multiple random questions from a database.
  - The frontend calls the API and displays the questions.
- **Code Editing.** As a new user, I want an environment to write the code for my questions so I can practice my coding skills firsthand.
  - The frontend uses the Monaco editor, and the user can interact with it.
- **Save Work.** As a new user, I want my draft saved in my browser so that I can return to it later.
  - The frontend saves code history to local storage.

### Sprint 2 – Submission Grading, Account Verification, Shared Lobby

**End date:** November 4, 2026

- **Code Submission.** As a user, I want to be able to submit my code to a judge so I can get feedback on my work.
- **Authentication.** As a user, I want to log in and log out so I can access my account securely and have access to all my game data.
- **Join Lobby.** As a user, I want to join or leave a pre-existing six-player lobby and see its current player count, so I can take part in a match.
- **Joining Teams.** As a user, I want to choose a team and see its members so that we can form two teams of three.

### Sprint 3 – Competitive Matches

**End date:** November 18, 2026

- **Start Match.** As a player in a lobby, I want to be able to mark myself as ready so everyone knows I am ready to start (like Valorant and Fortnite).
- **Collaboration.** As a player, I want to view my teammates' current code so I can understand what they have programmed as a solution, and offer help.
- **Communication.** As a player, I want to post and read team comments so that we can discuss solutions during the match.
- **Team Score.** As a player, I want to see the score updated during the match so I can track how we are doing.

### Sprint 4 – Usability & Additional Features

**End date:** December 2, 2026

- **Additional Game Mode.** As a player, I want to be able to play additional game modes because the main game mode might get boring. As a player, I want to have an option to play LeetBattle even though I am not as skilled at coding or solving DSA problems.
- **More Fleshed-Out Matchmaking.** As a player, I want skill-based matchmaking because I don't want to play against noobs when I want to play real matches.
- **Debug Major Issues.** As a user…

---

## Product backlog
