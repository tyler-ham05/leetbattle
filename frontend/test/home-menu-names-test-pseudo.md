# Home menu: three ways to play

(The Ladder is the main way to play, so it is "Play"; lobbies are "Custom Match" (it says what you get: a match set up your way, unrated). The menu is only ways to play: Host Lobby goes, since Custom Match's Create lobby does the same and more, and Settings and Log out live in the account menu at the top right, where they already are. The pages, their addresses and the Ladder page's own wording stay as they are.)

- The menu should read, in order: Play, Custom Match, Practice, Profile (the player's own profile, also in the account menu)
- Play should open /ladder
- Custom Match should open /lobby (the Lobbies page)
- Practice should open /editor
- Profile should open /profile
- Profile's description should read "Your rank, record and recent matches"
- Custom Match's description should read "Join an open lobby or start your own"
- Play should keep its description, "Queue for a 1v1, 2v2 or 3v3 match"
- Practice should keep its description, "Three random problems in the editor"
- The menu should have no Host Lobby
- The menu should have no Settings (it is in the account menu)
- The menu should have no Log out (it is in the account menu)
- The account menu should still offer Settings
- The account menu should still offer Log out
- Play should be selected when the page opens
- Arrow down from Play should move to Custom Match
- Arrow down twice from Play should reach Practice
- Arrow down three times from Play should reach Profile
- Arrow down from Profile should wrap round to Play
- Arrow up from Play should wrap round to Profile
- Enter with nothing focused should open the selected row, Play included

## Existing tests this task changes
- home.test.tsx: the order, the links and the first selected row become Play, Custom Match, Practice; links are found by names that start with the title, since "Play" is also part of "Custom Match"; its menu tests of Settings and Log out move to the account menu's tests (which already cover both); arrow up from the first row now wraps to Profile, not Log out
- home.test.tsx's Enter test and match-screens-polish.test.tsx's "six-player" test: they found the menu link by the word "Lobby"; they now find it as "Custom Match"
- ladder-menu.test.tsx (US-7-T-2): the Ladder option is now "Play", first in the menu; Enter opens it with no arrow presses
- host-lobby.test.tsx (US-9-T-1): every test in it is about the home screen's Host Lobby row, so the file is retired with the row (hosting is now Create lobby on the Lobbies page, covered by lobbies-page.test.tsx). host-lobby-room and host-lobby-socket stay: they test the lobby room, not the home screen
- home.test.tsx's "signs the player out from Log out" (the menu row) is retired; the account menu's Log out test in the same file stays
