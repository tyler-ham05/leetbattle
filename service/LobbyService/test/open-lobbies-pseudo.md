// Lobbies page: public lobbies anyone can see and join
// (Mock-up: the Lobbies artboard on https://claude.ai/artifact/Sntshx5pJfv9bJZpFkwtWr)

// Hosting chooses who can join
//  - A POST /lobby with { visibility: 'public' } should create a lobby that shows in GET /lobbies once its host is connected
//  - A POST /lobby with { visibility: 'code' } should create a lobby that does not show in GET /lobbies
//  - A POST /lobby with no body (the home page's Host Lobby) should create a code-only lobby, as today
//  - A POST /lobby with any other visibility should be refused with 400 "bad-visibility", and create no lobby
//  - A code-only lobby should still be joinable by its code, as today
//  - A browser should be able to send the visibility: the preflight for POST /lobby should allow the Content-Type header

// GET /lobbies lists the open public lobbies
//  - A GET /lobbies with no Authorization header should be refused as unauthorized
//  - With no public lobbies, GET /lobbies should answer with an empty list
//  - Each listed lobby should carry its code
//  - Each listed lobby should carry its host's display name
//  - Each listed lobby should carry its team size (1 to 3)
//  - Each listed lobby should carry how many players are in it
//  - Each listed lobby should carry its number of seats (two teams of its team size)
//  - When the host changes the team size, the listing should show the new size
//  - When a player joins, the listing's player count should go up
//  - A full lobby should still be listed, so players can see it's full
//  - Lobbies with a free seat should come before full ones
//  - Within each group, the newest lobby should come first
//  - A lobby counting down to its match should not be listed
//  - A lobby whose match has started should not be listed
//  - A lobby whose players have all disconnected (in their grace period) should not be listed
//  - A closed lobby should not be listed

// Existing tests this task changes
// None (host-lobby.test.ts posts with no body and still gets a code-only lobby; nothing asserts the absence of GET /lobbies).

// Custom Match tiles: each team's seats, for the team-coloured bars
//  - Each listed lobby should carry how many players are on team a (teamA)
//  - Each listed lobby should carry how many players are on team b (teamB)
//  - A player who hasn't picked a team yet should count in playerCount but in neither teamA nor teamB
//  - When a player moves from team a to team b, the listing should show teamA down by one and teamB up by one
