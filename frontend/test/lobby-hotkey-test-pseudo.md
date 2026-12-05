# Custom Match hotkey (lobby-hotkey.test.tsx)
(Drafted from the behaviour built; review and edit. One line = one test.)

## Space creates a lobby
- Space should ask LobbyService to host a lobby
- Space should write the new code into the boxes
- Space should work with nothing focused (e.g. after clicking the page heading)
- Pressing Space again should not create a second lobby
- Space should do nothing while typing in the code field
- Space should do nothing with Ctrl held
- Space should do nothing once a full code is typed (Create is hidden)
- Space should do nothing on the "already in lobby" prompt (it only made the one request from clicking Create)

## Hint
- Hovering Create a lobby should show a "Space" hint
