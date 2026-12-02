// Lobbies page: public lobbies anyone can see and join (pseudocode:
// test/open-lobbies-pseudo.md).
//
// Lobbies are hosted over HTTP (POST /lobby, now with a visibility) and listed
// with GET /lobbies. A lobby only lists once its host's socket is connected,
// the way the frontend opens /lobby/<CODE> right after hosting.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Socket } from 'socket.io-client';
import type { LobbySnapshot } from '../src/lobby-state';
import {
	GAME_SERVICE_URL,
	emitAndWaitForState,
	gameServiceResponse,
	lobbyClient,
	nextEvent,
	nextLobbyState,
	startTestService,
	tokenFor,
} from './helpers';

// Matches the disconnect grace startTestService sets (500 ms), plus some slack.
const PAST_GRACE_MS = 800;

// One lobby in GET /lobbies.
interface ListedLobby {
	code: string;
	host: string;
	teamSize: number;
	playerCount: number;
	seats: number;
}

let lobbyService: Awaited<ReturnType<typeof startTestService>>['service'];
let baseUrl = '';
let clients: Socket[] = [];

beforeEach(async () => {
	clients = [];
	// GameService's PUT /game is stubbed; LobbyService's own routes use the real fetch.
	const realFetch = globalThis.fetch;
	const gameService = vi.fn(() => Promise.resolve(gameServiceResponse(201, { gameId: 'stub-game-id', endsAt: Date.now() + 60_000 })));
	vi.stubGlobal('fetch', (url: string | URL, init?: RequestInit) => (
		String(url).startsWith(GAME_SERVICE_URL) ? gameService() : realFetch(url, init)
	));
	({ service: lobbyService, baseUrl } = await startTestService({ matchCountdownMs: 50 }));
});

afterEach(async () => {
	for (const client of clients) client.disconnect();
	await lobbyService.close();
	vi.unstubAllGlobals();
});

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// POST /lobby as `userId` with `body` (none at all when undefined).
async function post(userId: string, body?: unknown): Promise<Response> {
	const headers: Record<string, string> = { Authorization: `Bearer ${await tokenFor(userId)}` };
	if (body !== undefined) headers['Content-Type'] = 'application/json';
	return fetch(`${baseUrl}/lobby`, { method: 'POST', headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

// GET /lobbies as `userId`, and the lobbies it lists.
async function listed(userId = 'viewer'): Promise<ListedLobby[]> {
	const response = await fetch(`${baseUrl}/lobbies`, { headers: { Authorization: `Bearer ${await tokenFor(userId)}` } });
	return ((await response.json()) as { lobbies: ListedLobby[] }).lobbies;
}

// Connects `userId` to the lobby with `code` and waits for the first state.
async function connectTo(code: string, userId: string): Promise<Socket> {
	const client = lobbyClient(baseUrl, `/lobby/${code}`, await tokenFor(userId), `Player ${userId}`);
	clients.push(client);
	const initialState = nextEvent<LobbySnapshot>(client, 'lobby:state');
	client.connect();
	await initialState;
	return client;
}

// Hosts a lobby with `visibility` as `host` and connects the host to it.
async function hostAndConnect(host: string, visibility: 'public' | 'code' = 'public'): Promise<{ code: string; socket: Socket }> {
	const { code } = await (await post(host, { visibility })).json() as { code: string };
	return { code, socket: await connectTo(code, host) };
}

// Connects and joins one more player, waiting until the lobby counts them.
async function joinPlayer(code: string, userId: string): Promise<Socket> {
	const client = await connectTo(code, userId);
	await emitAndWaitForState(client, 'lobby:join', undefined, (state) => state.players.some((player) => player.userId === userId));
	return client;
}

// A public 1v1 lobby with both players seated: full.
async function fullOneVsOne(prefix: string): Promise<{ code: string; host: Socket; guest: Socket }> {
	const { code, socket: host } = await hostAndConnect(`${prefix}-host`);
	const guest = await joinPlayer(code, `${prefix}-guest`);
	await emitAndWaitForState(host, 'lobby:set-team-size', 1, (state) => state.teamSize === 1);
	return { code, host, guest };
}

// A full public 1v1 whose two players are on teams and ready: counting down.
async function countingDown(prefix: string): Promise<{ code: string; host: Socket }> {
	const { code, host, guest } = await fullOneVsOne(prefix);
	await emitAndWaitForState(host, 'lobby:join-team', 'a', (state) => state.players.some((player) => player.team === 'a'));
	await emitAndWaitForState(guest, 'lobby:join-team', 'b', (state) => state.players.some((player) => player.team === 'b'));
	const started = nextLobbyState(host, (state) => (state as LobbySnapshot & { countdownSecondsRemaining: number | null }).countdownSecondsRemaining !== null);
	host.emit('lobby:set-ready', true);
	guest.emit('lobby:set-ready', true);
	await started;
	return { code, host };
}

const codes = (lobbies: ListedLobby[]) => lobbies.map((lobby) => lobby.code);

describe('hosting chooses who can join', () => {
	it('lists a public lobby once its host is connected', async () => {
		const { code } = await hostAndConnect('pub-host', 'public');
		expect(codes(await listed())).toEqual([code]);
	});

	it('does not list a code-only lobby', async () => {
		await hostAndConnect('code-host', 'code');
		expect(await listed()).toEqual([]);
	});

	it('makes a lobby hosted with no body (the home page) code-only, as today', async () => {
		const { code } = await (await post('plain-host')).json() as { code: string };
		await connectTo(code, 'plain-host');
		expect(await listed()).toEqual([]);
	});

	it('refuses any other visibility with 400 "bad-visibility"', async () => {
		const response = await post('odd-host', { visibility: 'secret' });
		expect([response.status, (await response.json() as { error: string }).error]).toEqual([400, 'bad-visibility']);
	});

	it('creates no lobby for a refused visibility, so the player can still host', async () => {
		await post('retry-host', { visibility: 'secret' });
		expect((await post('retry-host', { visibility: 'public' })).status).toBe(201);
	});

	it('still lets a code-only lobby be joined by its code', async () => {
		const { code } = await hostAndConnect('private-host', 'code');
		const response = await fetch(`${baseUrl}/lobby/join/${code}`);
		expect(response.status).toBe(200);
	});

	// Sending JSON makes the browser ask first; Node's fetch skips that, so it's checked here.
	it('allows the Content-Type header in the preflight for POST /lobby', async () => {
		const response = await fetch(`${baseUrl}/lobby`, {
			method: 'OPTIONS',
			headers: { Origin: 'http://localhost:3000', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' },
		});
		expect(response.headers.get('access-control-allow-headers')?.toLowerCase()).toContain('content-type');
	});
});

describe('GET /lobbies lists the open public lobbies', () => {
	it('refuses a request with no Authorization header as unauthorized', async () => {
		const response = await fetch(`${baseUrl}/lobbies`);
		expect(response.status).toBe(401);
	});

	it('answers with an empty list when there are no public lobbies', async () => {
		expect(await listed()).toEqual([]);
	});

	it('gives each lobby its code', async () => {
		const { code } = await hostAndConnect('code-of-host');
		expect((await listed())[0].code).toBe(code);
	});

	it('gives each lobby its host\'s display name', async () => {
		// The name the lobby shows for the host: the one their page sends on
		// connecting (connectTo sends "Player <userId>").
		await hostAndConnect('ada');
		expect((await listed())[0].host).toBe('Player ada');
	});

	it('gives each lobby its team size', async () => {
		// A new lobby starts at the biggest team size, 3.
		await hostAndConnect('size-host');
		expect((await listed())[0].teamSize).toBe(3);
	});

	it('gives each lobby how many players are in it', async () => {
		const { code } = await hostAndConnect('count-host');
		await joinPlayer(code, 'count-guest');
		expect((await listed())[0].playerCount).toBe(2);
	});

	it('gives each lobby its number of seats (two teams of its size)', async () => {
		await hostAndConnect('seats-host');
		expect((await listed())[0].seats).toBe(6);
	});

	it('shows the new team size once the host changes it', async () => {
		const { socket } = await hostAndConnect('resize-host');
		await emitAndWaitForState(socket, 'lobby:set-team-size', 2, (state) => state.teamSize === 2);
		expect((await listed())[0].teamSize).toBe(2);
	});

	it('counts a player who joins', async () => {
		const { code } = await hostAndConnect('grow-host');
		const before = (await listed())[0].playerCount;
		await joinPlayer(code, 'grow-guest');
		expect((await listed())[0].playerCount).toBe(before + 1);
	});

	it('still lists a full lobby', async () => {
		const { code } = await fullOneVsOne('full');
		expect(codes(await listed())).toEqual([code]);
	});

	it('puts lobbies with a free seat before full ones', async () => {
		const full = (await fullOneVsOne('first-full')).code;
		const { code: open } = await hostAndConnect('later-open');
		expect(codes(await listed())).toEqual([open, full]);
	});

	it('puts the newest lobby first within each group', async () => {
		// Two full lobbies, then two with free seats, each pair oldest first.
		const fullOld = (await fullOneVsOne('full-old')).code;
		const fullNew = (await fullOneVsOne('full-new')).code;
		const { code: openOld } = await hostAndConnect('open-old');
		const { code: openNew } = await hostAndConnect('open-new');
		expect(codes(await listed())).toEqual([openNew, openOld, fullNew, fullOld]);
	});

	it('leaves out a lobby counting down to its match', async () => {
		await countingDown('countdown');
		expect(await listed()).toEqual([]);
	});

	it('leaves out a lobby whose match has started', async () => {
		const { host } = await countingDown('started');
		await nextEvent(host, 'lobby:game-started');
		expect(await listed()).toEqual([]);
	});

	it('leaves out a lobby whose players have all disconnected', async () => {
		const { socket } = await hostAndConnect('gone-host');
		socket.disconnect();
		// Inside the grace period: the lobby is still open, but nobody is there.
		await pause(100);
		expect(await listed()).toEqual([]);
	});

	it('leaves out a closed lobby', async () => {
		const { socket } = await hostAndConnect('closed-host');
		socket.disconnect();
		await pause(PAST_GRACE_MS);
		expect(await listed()).toEqual([]);
	});
});

// Custom Match tiles: each team's seats, for the team-coloured bars.
interface TeamCounts {
	teamA: number;
	teamB: number;
}

describe('GET /lobbies gives each team\'s seats', () => {
	const firstListed = async () => (await listed())[0] as ListedLobby & TeamCounts;

	it('gives how many players are on team a', async () => {
		const { socket } = await hostAndConnect('team-a-host');
		await emitAndWaitForState(socket, 'lobby:join-team', 'a', (state) => state.players.some((player) => player.team === 'a'));
		expect((await firstListed()).teamA).toBe(1);
	});

	it('gives how many players are on team b', async () => {
		const { code } = await hostAndConnect('team-b-host');
		const guest = await joinPlayer(code, 'team-b-guest');
		await emitAndWaitForState(guest, 'lobby:join-team', 'b', (state) => state.players.some((player) => player.team === 'b'));
		expect((await firstListed()).teamB).toBe(1);
	});

	it('counts a player with no team in playerCount but in neither team', async () => {
		// The host and a guest are in the lobby; neither has picked a team.
		const { code } = await hostAndConnect('no-team-host');
		await joinPlayer(code, 'no-team-guest');
		const lobby = await firstListed();
		expect([lobby.playerCount, lobby.teamA, lobby.teamB]).toEqual([2, 0, 0]);
	});

	it('moves a player from team a to team b', async () => {
		const { socket } = await hostAndConnect('switch-host');
		await emitAndWaitForState(socket, 'lobby:join-team', 'a', (state) => state.players.some((player) => player.team === 'a'));
		await emitAndWaitForState(socket, 'lobby:join-team', 'b', (state) => state.players.some((player) => player.team === 'b'));
		const lobby = await firstListed();
		expect([lobby.teamA, lobby.teamB]).toEqual([0, 1]);
	});
});
