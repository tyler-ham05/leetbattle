# Release Plan

**Product name:** LeetBattle
**Team name:** LeetBattle
**Release name:** LeetBattle MVP (v1.0.0)
**Release date:** December 1, 2026
**Revision number:** 2
**Revision date:** December 1, 2026

| Revision | Date | Release name | Notes |
|---|---|---|---|
| 1 | October 22, 2026 | LeetBattle MVP (v0.1) | Original plan: [release-plan-v1.md](release-plan-v1.md) |
| 2 | December 1, 2026 | LeetBattle MVP (v1.0.0) | Goals and sprints updated to match what was built |

---

## High-level goals

- **Team-based competition.** Six players should be able to join a lobby and form two teams of three. Both teams are then assigned a pool of questions, and each player can pick three questions to work on.
- **Browser-based coding.** Players should be able to write solutions in an editor and submit the code for automated grading.
- **Team collaboration.** Players should be able to view the editor their teammate is on, and exchange comments during a match.
- **Match results.** Each team is scored on its submissions. The winner is the first team to complete all of its questions, or the team ahead when the timer runs out. Players gain or lose Elo depending on their team's result.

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

**End date:** November 4, 2026 · Plan: [sprint-2-plan.md](sprint2/sprint-2-plan.md)

- **Code Submission.** As a user, I want to be able to submit my code to a judge so I can get feedback on my work.
- **Authentication.** As a user, I want to log in and log out so I can access my account securely and have access to all my game data.
- **Join Lobby.** As a user, I want to join or leave a pre-existing six-player lobby and see its current player count, so I can take part in a match.

### Sprint 3 – Competitive Matches

**End date:** November 18, 2026 · Plan: [sprint-3-plan.md](sprint3/sprint-3-plan.md) · Report: [sprint-3-report.md](sprint3/sprint-3-report.md)

- **Start Match.** As a player in a lobby, I want to be able to mark myself as ready so everyone knows I am ready to start.
- **Collaboration.** As a player, I want to view my teammates' current code so I can understand what they have programmed as a solution, and offer help.
- **Communication.** As a player, I want to post and read team comments so that we can discuss solutions during the match.
- **Team Score.** As a player, I want to see the score updated during the match so I can track how we are doing.
- **UI/UX.** As a player, I want every page to look consistent, load smoothly and be easy to get around so that the app feels like one game and I never get stuck on a page.
- **In-Game.** As a player, I want to go from the lobby into a timed coding match where I can ban questions, write and run code, and see the score, so I can compete and pick up where I left off if I disconnect.

### Sprint 4 – Competitive Matches

**End date:** December 2, 2026 · Plan: [sprint-4-plan.md](sprint4/sprint-4-plan.md)

- **More Fleshed-Out Matchmaking.** As a player, I want skill-based matchmaking because I don't want to play against noobs when I want to play real matches.
- **Cohesive Gameplay.** As a player, I want the gameplay experience to be cohesive and fair, with a good balance between RNG and player skill.
- **Multiple Lobbies.** As a player, I want multiplayer lobbies like Among Us that can be joined with a code, to make playing games with friends easier.
- **Polished Match Experience.** As a player, I want the lobby, match and result screens to be clear, responsive and satisfying, so that every game feels smooth from joining to the final score.

---

## Product backlog

- As a player, I want my programmed solution to be judged by how optimal it is, because a player programming a slower solution shouldn't be rewarded the same points as me.
- As a player, I want to create a public lobby in which people exploring the Lobby page can join a match, so that my only way of playing other random players isn't through a league system.
- As a player, I want to play different game modes, such as a quick 5-minute match, and have a different rating for this kind of game mode, so I can specialize in certain types of problem solving.
- As a player, I want to be able to view other profiles with their rankings so that I can befriend them and party with them for matches.
