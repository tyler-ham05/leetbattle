# Player ids on queue:matched (match screens: ranks on the Ladder seats)

(The Ladder shows every seated player's rank. QueueService doesn't know ratings, so it sends each player's id next to their name, and the frontend looks the rating up in AuthService. The names (`yourTeam`, `rivals`) stay exactly as they are.)

## Own team (yourTeamIds)
- In a 1v1, the first player should get yourTeamIds with exactly their own user id
- In a 2v2, a team-a player should get the two team-a user ids as yourTeamIds, in queue order
- A team-b player in a 2v2 should get the two team-b user ids as yourTeamIds, in queue order
- In a 3v3, a team-a player should get the three team-a user ids as yourTeamIds, in queue order

## Rivals (rivalIds)
- In a 1v1, the first player should get the second player's user id as the only rival id
- In a 2v2, a team-a player should get the two team-b user ids as rivalIds, in queue order
- A team-b player in a 2v2 should get the two team-a user ids as rivalIds, in queue order
- The receiving player's own user id should not appear in their rivalIds

## Ids line up with names
- In a 2v2, yourTeamIds[i] should belong to the player named yourTeam[i]
- In a 2v2, rivalIds[i] should belong to the player named rivals[i]
- A party queued together should get each member's own user id, in the party's order

## Existing behaviour
- Every matched player should still get yourTeam and rivals with the same names as before
- When GameService fails, no player should receive queue:matched

## Existing tests this task changes
None (matched-teams.test.ts reads `.yourTeam` and `.rivals` only; nothing asserts the whole payload).
