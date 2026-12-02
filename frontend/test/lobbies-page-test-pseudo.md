# Lobbies page (/lobby): open lobbies, create a lobby, join by code

(Mock-up: the Lobbies artboard on https://claude.ai/artifact/Sntshx5pJfv9bJZpFkwtWr. The home page stays as it is: its Lobby row opens this page, and its Host Lobby still makes a code-only lobby. No test reaches LobbyService: fetch is faked.)

## The page
- The heading should read "Lobbies"
- The line under it should read "Join an open lobby, start your own, or enter a friend's code."

## Open lobbies
- The page should ask LobbyService for GET /lobbies with the player's token
- Each open lobby should show as a row with its host's name, as "vefvev2's lobby"
- A row should show the lobby's team size, as "2v2"
- A row should show the lobby's mode, "Classic"
- A row should show its players out of its seats, as "3 / 4 players"
- A row should show one seat bar per seat, filled for each player
- A row with a free seat should have a "Join" button named "Join vefvev2's lobby"
- Clicking Join should open /lobby/<code>
- A full lobby's button should read "Full" and be disabled
- The count above the list should read "3 open", counting only lobbies with a free seat
- The list should refresh every 5 seconds while the page is open
- The page should stop refreshing once it is closed

## No open lobbies
- With no lobbies, the page should read "No open lobbies right now"
- With no lobbies, it should say "Start one and it shows up here for everyone else."
- With no lobbies, a "Create lobby" button should sit in the empty list
- If the list can't be loaded, the page should read "Couldn't load lobbies" (as a status, not an alert, so it never mixes with the code field's errors) and still offer Create lobby and the code field

## Create lobby
- The top of the page should have a "Create lobby" button
- Clicking it should open a "Create lobby" dialog
- The dialog should offer who can join: "Anyone" and "Code only"
- "Anyone" should be picked to begin with
- With "Anyone" picked, the note should read "It shows in Open lobbies, and friends can still use the code."
- With "Code only" picked, the note should read "Hidden from Open lobbies. Share the code to invite people."
- Create with "Anyone" should POST /lobby with { visibility: 'public' }
- Create with "Code only" should POST /lobby with { visibility: 'code' }
- Once created, the page should open /lobby/<code>
- If the player is already in a lobby, the dialog should say "You are already in a lobby. Leave it before hosting another."
- If hosting fails for any other reason, the dialog should say "Could not host a lobby. Try again."
- Cancel should close the dialog without creating a lobby

## Join by code (US-9-T-2, unchanged)
- The code field, its checks and its errors should work exactly as before (the "Lobby code" field and the "Join Lobby" button)

## Look
- Corners should be crisp (8px or less); no dashed or dotted borders
- Numbers should use the main font; only the typed code stays mono

## Existing tests this task changes
- join.test.tsx: the page now also loads the open lobbies when it opens; the test file fakes that look-up as an empty list (one line), so its requests and checks are unchanged
- home.test.tsx / host-lobby.test.tsx: none (the home page is unchanged; hosting there sends no body, which LobbyService treats as code-only)

## Who can join: one box, one sliding highlight
(The picked option's right edge was hidden: "Code only" was drawn one pixel over it.)
- The two options should sit in one box with one solid border all the way round, so no edge is ever covered
- The picked option should be shown by one highlight behind it
- Picking "Code only" should slide the highlight across to it
- The highlight should slide smoothly, and not move at all with reduced motion (it jumps)
