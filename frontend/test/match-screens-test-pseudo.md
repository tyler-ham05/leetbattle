# Match screens: ranks on the Ladder seats, a clearer ban vote, points per question

(From the canvas https://claude.ai/artifact/Sntshx5pJfv9bJZpFkwtWr, without the average ratings. No test reaches a backend service: AuthService's GET /users/:id and the sockets are faked.)

## Ladder: every seated player's rank
- The player's own seat should show no rank (the big rank in the middle is theirs)
- The player's own rank should never be looked up in AuthService
- A party member's seat should show that member's league, from GET /users/:id with their user id
- A party member's seat should show that member's rating
- Once matched, a rival's seat should show that rival's league, looked up by the id in rivalIds
- Once matched, a rival's seat should show that rival's rating
- Each player should be looked up once, however often the seats re-render
- A seat still searching should show no emblem, league or rating
- A "Player found" seat (no name yet) should show no rank
- If a player's look-up fails, their seat should still show their name, with no rank
- With no ids on queue:matched (an older QueueService), the rival seats should show names only
- A party member's seat should show that member's league emblem (named after their league for screen readers)
- A seat's emblem should be under 64px, so it draws the bold chevrons that read at small sizes
- The rank line should use the main font, with no `font-mono` or `tabular-nums`
- The Ladder should not show an average rating
- Once matched, the seats should stay up for 1.2 seconds (not 0.6) before the match-start screen, so the rivals' ranks can be read
- The game should still open 2.8 seconds after the match-start screen appears (4 seconds in all, inside GameService's 5)

## Ban vote: fewer words
- The heading should read "Ban a question"
- With five questions and three in play, the line under it should read "Each team bans one. You play the three left."
- With four in play, the line should say "the four left" (the count comes from the game state, not the pool's size)
- A question's label should read "Q1" (not "Question 1")
- The status sentence should still be there for screen readers, but not shown

## Ban vote: a real Ban button
- A question you can vote on should show a "Ban" button
- The Ban button should be named after its question for screen readers ("Ban question 1")
- Clicking Ban should send the vote for that question
- The Ban button should have a solid red-tinted fill and a solid red border (not just red text)
- The question you voted for should read "Your ban"
- The question you voted for should have a red border
- A question a teammate voted for should show their name, followed by "voted"
- The vote count should show one bar per voter
- One bar should be filled for each vote in
- With five questions, all five should sit in one row on a wide screen

## Result: points per question
- Each team's cell should show the points it earned on that question
- A solved question's cell should read "Solved" under the points
- A question scored without solving should read "6 of 10 tests" under the points
- A question a team didn't score on should show "–"
- Each question should show its difficulty
- Each question should show what it's worth ("Worth 150")
- A Total row should show each team's points
- Each team's total should match its final score
- Points should be in the team's colour; the losing team's total in the muted colour
- Points should use the main font, with no `font-mono` or `tabular-nums`

## Existing tests this task changes
- ban-vote.test.tsx: the vote buttons are found by the name /Vote to ban/; they become "Ban question N"
- ban-vote.test.tsx: "Your vote" becomes "Your ban"
- ban-vote.test.tsx: the intro read "played on the nine"; it now reads "the nine left"
- match-start.test.tsx and ladder.test.tsx: MATCH FOUND lasted 600 ms (game at 3.4 s); it now lasts 1.2 s (game at 4 s)
- game.test.tsx: the ban heading is now "Ban a question", and the vote buttons "Ban question N"
- score-feed.test.tsx: a question's row header now also holds its difficulty and "Worth 150", so its title is read from the title inside it; the Total label is a plain cell, so there is still one row header per question
- The other Ladder tests (ladder-launcher, ladder-return, ladder-party, ladder, match-start, rank-emblems) fake the rank look-up, so they never reach AuthService

## Ladder background: the digits look evenly spaced
(The same digit faces outward on the left and inward on the right, so the left one looks further out. Each size nudges both digits right by an amount picked by eye on the canvas.)
- In 1v1, the background's digits should be nudged right by 0.04em
- In 2v2, the background's digits should be nudged right by 0.01em
- In 3v3, the background's digits should not be nudged
- The "v" should never be nudged
- Once the size is shown, the digits should sit at their nudge (not at none), and the CSS should use the nudge
- With reduced motion, the digits should still sit at their nudge (just without sliding there)

## Ban screen: the questions first, a shorter vote
(The ban is the first thing a player does in a match, so it leads the page: "Ban a question" is the page's heading with its clock beside it, the questions come right under it, and the two teams follow. The vote lasts 15 seconds, not 30.)
- While banning, the page's heading should read "Ban a question"
- While banning, the vote clock ("Votes close in") should sit in the heading's row
- While banning, there should be only one "Ban a question" heading (the ban screen doesn't repeat it)
- While banning, the questions should come before the teams on the page
- Outside the ban (while players are still connecting), the heading should read "Match" (in play there's no page heading: it's the editor)
- On its own (no page heading around it), the ban screen should still show its "Ban a question" heading
