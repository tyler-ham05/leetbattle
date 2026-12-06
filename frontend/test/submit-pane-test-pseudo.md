# Submit result pane, solve moment, shortcut hint, 1v1 feed, rank update retry
(Drafted from the behaviour built on task/US-10-lobby-and-menu-fixes. Review and edit; each line is one test.)

## Submit result takes over the question pane (submit-pane.test.tsx)
- After Submit, the result should show in the question pane, before the editor in the page
- After Submit, the question description should be hidden
- After Submit, the question number tabs should still be there
- After Submit, the result should have a "Close submission result" button
- Clicking the close button should remove the result
- Clicking the close button should show the question description again
- Running the code should close the Submit result
- After Run, the Run result should still show on the case tabs
- A refused match submission should still show as an alert above the case tabs

## First solve in practice (submit-pane.test.tsx)
- The first Accepted Submit on a question should play the solve moment, reading "Q1" and "Solved"
- A Wrong Answer Submit should not play the solve moment
- Submitting Accepted again on an already solved question should not play it again

## Shortcut hint (submit-pane.test.tsx)
- Hovering Submit should show "Ctrl Shift Enter" hint after 150ms (so quick, not 500ms)
- Other tooltips should still wait (hovering a plain Tooltip shows nothing at 150ms)

## 1v1 solved line (submit-pane.test.tsx)
- In a 1v1 (solo), when the player's team solves Q1 the line should say "You solved Q1"
- In a 1v1, when the rival solves Q1 the line should say "Rival solved Q1"
- Not solo, it should still say "Your team solved Q1"

## Rank update after a ladder game (rank-retry.test.tsx)
- When the ladder game ends and the match is not there yet, the player should be reloaded (refresh)
- If this game is already in the recent matches, the player should not be reloaded
- If the match isn't in the recent matches yet, the player should be reloaded again a second later
- If the rating change never arrives, the result should say "Rank update unavailable"
- If the rating change is there, the result should not say "Rank update unavailable"
