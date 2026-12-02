# Custom Match page (/lobby): the approved Arena design, built for real

(Design: the Arena artboard on https://claude.ai/artifact/S4MDRAszGf9krEJd1n5dm7. It replaces the plain Lobbies page; the same LobbyService calls stay: GET /lobbies (now with teamA/teamB), POST /lobby with a visibility, GET /lobby/join/<code>. No test reaches a backend: fetch is faked.)

## Heading
- The heading should read "Custom Match"
- The heading should draw in once with the pen wipe (its own lb-cm-word / lb-cm-tip classes: the landing page's wait for the landing intro and blink forever)
- The pen bar should blink three times, then fade away
- There should be no line of text under the heading

## Join by code: four big boxes
- The code field should be labelled "Have a code?" and named "Lobby code" for screen readers
- The code should show as four boxes, one per character
- A typed character should appear in its own box
- Lower-case letters should become upper case
- I, O, 0 and 1 should be dropped as they are typed
- The box the next character goes in should show a blinking pen bar while the field has focus
- No more than four characters should be taken
- With all four in, a "Join <code>" button should appear
- With fewer than four, there should be no Join button
- Join should check GET /lobby/join/<code> and open /lobby/<code> on a 200
- A 404 should say "Lobby not found, please try again"
- Any other failure should say "Failed to communicate with server, please try again"

## Lobby tiles
- The first tile should be Create lobby
- Each open lobby should be a tile with its host's name
- A tile should read "<n>v<n> Classic"
- A tile should read "<players> / <seats> players"
- A tile should have one bar per Team 1 seat, filled for each Team 1 player, in the primary colour
- A tile should have one bar per Team 2 seat, filled for each Team 2 player, in the secondary colour
- A player with no team yet should count in "players" but light no bar
- Each team's bars should be named for screen readers ("Team 1: 2 of 3")
- A tile with a free seat should have a Join button named "Join <host>'s lobby" that opens /lobby/<code>
- A full tile should have a disabled "Full" button and look faded
- The team size should sit behind each tile as giant faint mono text, hidden from screen readers
- The giant text should be sized from the tile's width (cqw) and centred
- The giant digits should take the Ladder's nudge: 0.04em for 1v1, 0.01em for 2v2, none for 3v3
- The list should refresh every 5 seconds while the page is open, and stop once it closes
- A new lobby's tile should rise in; a tile already shown should not replay its entrance on refresh

## No open lobbies / list failed
- With no lobbies, the grid should read "Nobody is hosting right now." beside the Create lobby tile
- With no lobbies, it should say "Your lobby will be the first tile here."
- If the list can't be loaded, it should say "Couldn't load lobbies" as a status (not an alert), and Create lobby and the code boxes should still work

## Create lobby: the card flip
- Clicking Create lobby should flip the tile over (the flip turns 180 degrees)
- The back should ask "Who can join?" with "Anyone" and "Code only"
- "Anyone" should be picked to begin with
- The two options should sit in one box with one border and one sliding highlight
- With "Anyone", the note should read "Shows here as a tile for everyone."
- With "Code only", the note should read "Only people with the code."
- Back should flip the tile to the front again without creating a lobby
- While flipped, the front should be hidden from screen readers and the keyboard, and the back shown; and the other way round when not
- Create with "Anyone" should POST /lobby with { visibility: 'public' }
- Create with "Code only" should POST /lobby with { visibility: 'code' }
- Once created, the back should show the new code (written in with the pen wipe), then open /lobby/<code>
- If the player is already in a lobby, the back should say "You are already in a lobby. Leave it before hosting another."
- Any other failure should say "Could not host a lobby. Try again."

## Motion and look
- With reduced motion: no flip animation (it swaps), no pen wipe, no rising tiles, no sheen
- Corners should be 8px or less; no dashed or dotted borders; numbers in the main font, only the code boxes and the giant team size in mono

## Existing tests this task changes
- lobbies-page.test.tsx: retired, replaced by these tests (the plain Lobbies page it tested is replaced; its checks of the list, Create and the code field are carried over above)
- join.test.tsx (US-9-T-2): its "example code" test is retired (the four empty boxes replace the field's example); the code is now typed into the four boxes; the field keeps its "Lobby code" name and the same checks and messages, but the button reads "Join <code>" and only appears with four characters, so its "Join Lobby" button finder changes

## The opening plays only when the player clicks into Custom Match
(The heading's pen wipe, the code boxes and the tiles rising in play when the player opens Custom Match from the home menu. A reload, coming back from a lobby, or typing the address shows the page settled. A lobby that turns up later still rises in, and the Create card still flips when clicked.)
- Opened from the home menu's Custom Match (click), the heading should draw in with the pen wipe
- Opened from the home menu with Enter on Custom Match, the heading should draw in with the pen wipe
- Opened any other way, the heading should show settled (no pen wipe, no pen bar)
- Opened any other way, the code boxes should not rise in
- Opened any other way, the first lobbies' tiles should not rise in
- Opened any other way, a lobby that turns up on a later refresh should still rise in
- The opening should play once: opening the page again without the home menu should show it settled
- The home menu's other rows should not set off the opening

## Existing tests this task changes
- custom-match-page.test.tsx's "draws in with the pen wipe": the page is now opened as if from the home menu for it
