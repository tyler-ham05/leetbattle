# Dev-only demo matches that change the real rating (for testing matchmaking)

(Runs against AuthService with its test database. DEV_TOOLS is switched on and
off per test; no other service is involved.)

## POST /dev/demo-match with DEV_TOOLS=true
- A demo win should raise a new player's rating from 50 to 66 (a rated 1v1 against an equal opponent)
- A demo loss should lower a new player's rating from 50 to 34
- A demo win should count as a win in GET /me
- A demo loss should count as a loss in GET /me
- A demo match should be added to the player's recent matches
- The response should be the player's updated account
- A body without won: true or false should return 400
- Without a login token it should return 401

## With DEV_TOOLS off (the default, and every deployed AuthService)
- POST /dev/demo-match should return 404
- It should change nothing
