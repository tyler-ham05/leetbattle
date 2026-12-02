# Dev scripts

Run these from the project root. Both need LobbyService/GameService and the dev Postgres up (`npm run start`), and a `SECRET` set in the root `.env`.

## insert-game

Starts a real match directly through GameService's API (no lobby involved), for testing the practice editor's teammate workspace tabs.

```
npm run insert-game -- --email you@example.com [--teammates 0|1|2] [--teammate-email teammate@example.com ...]
```

- `--email` (required): a real AuthService account. Sign up with it on the frontend first.
- `--teammates`: total teammate slots besides you (default 2). Any slot without a `--teammate-email` is filled by a bot.
- `--teammate-email`: a real account for a teammate slot instead of a bot. Repeat for up to two teammates.

Prints the match's `/game/<id>` URL for each real player to log in and open.

## dev-bots

Fills an already-hosted lobby with bots through the real lobby socket, so you can start a match without rounding up real teammates.

```
npm run dev-bots -- --code ABCD [--team-size 1|2|3]
```

- `--code` (required): the lobby's code. Log into the frontend, click Host Lobby, and note the code first.
- `--team-size`: only matters if a bot ends up host after you leave (default 3, meaning 5 bots with you in the lobby). Use 2 or 3 to exercise banning/picking; 1 skips both.

Bots ready up once the lobby is full, then play along in the match: each bans one problem and picks one for itself.

## test

Runs every component's test suite, one after another: AuthService, CodeService, LobbyService, GameService, QueueService, then the frontend. Starts the dev Postgres first if it isn't already running.

```
npm run test
```

Each component can also be tested on its own, e.g. `cd service/AuthService && npm test` or `npm run test-auth` from the root.
