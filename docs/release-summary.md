# Release Summary

**Product name:** LeetBattle
**Team name:** LeetBattle
**Date:** December 1, 2026

---

## Key user stories and acceptance criteria

### US-6 (Sprint 3): In-Game

> As a player, I want to go from the lobby into a timed coding match where I can ban questions, write and run code, and see the score, so I can compete and pick up where I left off if I disconnect.

**Acceptance criteria**
- When a lobby starts, all players move through ban → pick → coding without refreshing.
- Players can ban questions and pick up to three questions.
- Submitting code is scored on the share of test cases passed, and the team's score updates.
- A player who refreshes or disconnects can get back into the match through the Rejoin Match button.

### US-5 (Sprint 3): Communication

> As a player, I want to post and read team comments so that we can discuss solutions during the match.

**Acceptance criteria**
- During a match, players can send and read messages in a team-only chat, live.
- The other team never sees your team's messages.
- Chat is protected against spam (500-character limit, 1 message per second) and against HTML/script injection, and old messages are cleaned up after 10 days.

### US-7 (Sprint 4): More Fleshed-Out Matchmaking

> As a player, I want skill-based matchmaking because I don't want to play against noobs when I want to play real matches.

**Acceptance criteria**
- Players have a skill rating that updates after every ranked match, using a documented system.
- Players can queue alone or as a party and are matched with players of similar skill, without waiting forever.
- Matched players go straight from the queue into the match.
- Each player's profile shows their rank and can be personalized with an icon and a description.

### US-9 (Sprint 4): Multiple Lobbies

> As a player, I want multiplayer lobbies like Among Us that can be joined with a code, to make playing games with friends easier.

**Acceptance criteria**
- Any player can host their own lobby and get a unique join code.
- Friends can join with the code or a shared link, and get a clear message if they can't join.
- Multiple lobbies can run at the same time without interfering with each other.
- Hosts can make their lobby public so anyone can find and join it.

---

## Known problems

- **Test case selection snaps back.** In a match, when changing the selection below the editor from Case 1 to Case 2, the selection rubber-bands back to Case 1.
- **Matchmaking can wait forever.** If not enough players are queued, or their ranks are too far apart, a player can stay in the queue indefinitely.
- **Forfeit gives no feedback.** The Forfeit button does not show how many teammates have voted to forfeit or how many votes are needed for the team to forfeit the match.
- **Some questions time out.** Questions with longer inputs or heavier operations can time out in the grading service.
- **Grading can finish after the match ends.** Submission and grading can continue past the end of a match's countdown. The score shown to players does not change, but the backend still records the newly graded submission, so the two are out of sync.
- **Password reset emails are not sent.** Password resets do not send an email.
- **Team chat appears in 1v1 matches.** Team chat should not be shown in 1v1 matches, where there are no teammates.

---

## Product backlog

- As a player, I want my programmed solution to be judged by how optimal it is, because a player programming a slower solution shouldn't be rewarded the same points as me.
- As a player, I want to create a public lobby in which people exploring the Lobby page can join a match, so that my only way of playing other random players isn't through a league system.
- As a player, I want to play different game modes, such as a quick 5-minute match, and have a different rating for this kind of game mode, so I can specialize in certain types of problem solving.
- As a player, I want to be able to view other profiles with their rankings so that I can befriend them and party with them for matches.
