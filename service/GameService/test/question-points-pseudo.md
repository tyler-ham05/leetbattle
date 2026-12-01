# Points per question in game:state (match screens: result breakdown)

(The result screen shows the points each team earned on each question, and how many tests that score came from. GameService already keeps each team's best score per question (`bestScore`); `game:state` now sends it as `questionPoints`, keyed by team, then task id: `{ points, passed, total }`. A question a team hasn't scored on is left out.)

## Before anyone scores
- A new game's state should have questionPoints with an empty entry for each team

## Scoring
- After team a submits a question and passes 6 of 10 tests, team a's questionPoints for it should be { points: 6/10 of the question's points (floored), passed: 6, total: 10 }
- After team a solves a question (10 of 10), its questionPoints for it should be the question's full points with passed 10 and total 10
- After team a scores on a question, team b's questionPoints should not have that question
- A submission that passes no tests should not add the question to the team's questionPoints

## Only the best submission counts
- After 6 of 10 and then 8 of 10 on the same question, the team's entry should be the 8 of 10 one
- After 8 of 10 and then 3 of 10 on the same question, the team's entry should stay the 8 of 10 one

## Adds up
- The points in a team's questionPoints should add up to that team's score

## Both teams see both
- Team a's game:state should include team b's questionPoints (the result screen shows both)

## Existing tests this task changes
None (socket.test.ts and service.test.ts read single fields of game:state; nothing asserts the whole state).
