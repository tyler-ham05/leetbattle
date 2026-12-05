# Ladder hotkeys (ladder-hotkeys.test.tsx)
(Drafted from the behaviour built; review and edit. One line = one test.)

## 1, 2 and 3 pick the team size
- 1 should pick 1v1
- 3 should pick 3v3
- 2 should pick 2v2 after another size
- 1 should work right after the Team size tile was clicked
- The keys should do nothing while queued
- The keys should do nothing with Ctrl held

## Space plays and leaves
- Space should play the chosen size
- Space while waiting in the queue should leave it
- Space should not leave once a match is found
- Space should not play while typing in a text field
- Hovering PLAY should show a "Space" hint

## Hint on the Team size tile
- Hovering the tile should say "Press 1, 2 or 3"
- The hint should be hidden while the tile's menu is open
- The hint should not show while queued
