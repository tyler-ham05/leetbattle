// US-10 UI fixes: hosting while already in a lobby (host-lobby.test.ts)

 // A player who is already in a lobby asks to host
 //  - The 409 answer should still say already-in-lobby
 //  - The 409 answer should carry the code of the lobby the player is in
 //  - Without replace, the player should stay in their lobby and no lobby should be created

 // A player who is already in a lobby asks to host with replace true
 //  - The answer should be 201 with a new code
 //  - The player should have left their old lobby
