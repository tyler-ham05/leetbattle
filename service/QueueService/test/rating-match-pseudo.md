# Matching ladder players on rating (US-7-T-4)

(AuthService is a stand-in that reports each player's rating and league; GameService is a stand-in too.
The 15 s and 30 s steps are shortened to 150 ms and 300 ms so the tests don't wait.)

## The matchmaking rules on their own
- A party of a 1500 and a 100 should have an MMR of 1150 (average + half the gap to the highest)
- A party of one should have its player's rating as its MMR
- A party whose members have the same rating should have that rating as its MMR
- Up to 15 seconds of waiting, the rating window should be ±100
- From 15 seconds, the window should be ±200
- From 30 seconds, the window should be ±400
- The league cap counts tiers (Bronze, Silver, Gold, Platinum, Diamond), not divisions:
- Bronze I and Bronze III should be 0 tiers apart
- Bronze and Silver should be 1 tier apart
- Bronze and Gold should be 2 tiers apart
- Bronze and Platinum should be 3 tiers apart
- Platinum III and Diamond should be 1 tier apart
- A league QueueService doesn't know should count as Bronze

## The queue
- QueueService should read each joining player's rating from AuthService (GET /users/:id)
- Two 1v1 players within 100 of each other should be matched straight away
- Two 1v1 players 150 apart should not be matched in the first step
- Two 1v1 players 150 apart should be matched once one has waited into the second step, without anyone else joining
- Two 1v1 players 300 apart should not be matched in the second step
- Two 1v1 players 300 apart should be matched once one has waited into the third step
- Two 1v1 players 500 apart should never be matched
- Players in neighbouring tiers (a Bronze I at 50 and a Silver I at 300) should be matched once the window allows
- A party of a 700 and a 51 should be matched against two 400s once it has waited into the second step
- A party member should never be matched against players more than two tiers away (Diamond + Bronze party vs two Platinum III), even when the MMRs are close
- A party should be matched against players within its window, using its MMR
- A party should not be matched against players outside its window
- Party members from far-apart leagues should be able to queue together
- When more than one match is possible, the players who joined first should be picked
- If AuthService can't be reached, the player should get a "rating-unavailable" error
- If AuthService can't be reached, the player should not be queued
- The game request should give party members their party's id
- The game request should give solo players no party id
