---
id: US-8-T-4
story: US-8
sprint: 4
assignee: tyler-ham05
estimate_hours: 2
---

# Allow players to pick multiple questions before moving to gameplay

## Description
Serves the Cohesive Gameplay story (#142). Follows up US8-Task2 (#184). Found in the code review of PR #201.

In a 2v2 or 3v3, the pick phase ends as soon as every player has claimed one question, so most of the pool is never handed out.

In service/GameService/src/server.ts, everyonePicked only checks picks.has(userId).
autoAssignPicks only fills players who have no picks at all.
Example: in a 3v3, 9 questions are left after bans, with a limit of 3 each. Each player clicks one question and the phase switches to playing straight away. Each editor then shows only that player's 1 question, so the team can only ever solve 3 of its 9.

(note, suspected to be caused when resolving merge conflict)

Out of scope:
Direct UI changes (only logic)

## Specs
service/GameService
- Users should be able to pick up to (# of questions / # players)
- Users that do not pick the maximum amount of questions should be assigned the max amount of questions randomly

## Requirements
- Codeservice not fast forward to gameplay once questions have been picked to let players redo their question assignment 
- Codeservice should automatically assign questions to users if not picked, in list order by player
- Every player should be assigned the maximum amount of questions
- Questions can be assigned sequentially for simplicity

## Acceptance criteria
1. The pick phase should not end early, and should instead be on a timer
2. When time runs out, leftover questions go to players who are under their limit.
3. In a 3v3 with 9 questions, every question ends up with a player.
