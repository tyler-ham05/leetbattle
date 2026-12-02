// Dev-only demo matches that change the real rating, so matchmaking can be
// tested locally without playing real games. The profile's Win / Lose demo
// panel calls POST /dev/demo-match, which records a rated 1v1 against an
// opponent at the player's own rating. It only exists when DEV_TOOLS=true:
// deployed AuthService never sets it, so there it answers 404.
//
// POST /dev/demo-match with DEV_TOOLS=true
//  - A demo win should raise a new player's rating from 50 to 66 (a rated 1v1 against an equal opponent)
//  - A demo loss should lower a new player's rating from 50 to 34
//  - A demo win should count as a win in GET /me
//  - A demo loss should count as a loss in GET /me
//  - A demo match should be added to the player's recent matches
//  - The response should be the player's updated account
//  - A body without won: true or false should return 400
//  - Without a login token it should return 401
// With DEV_TOOLS off (the default, and every deployed AuthService)
//  - POST /dev/demo-match should return 404
//  - It should change nothing
import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { request } from './setup';

interface Player { id: string; token: string }

async function signUp(): Promise<Player> {
	const res = await request.post('/signup').send({
		email: `demo-match-${randomUUID()}@example.com`,
		password: 'correct-horse-battery-staple',
		name: 'Demo Match',
	});
	return { id: res.body.user.id, token: res.body.token };
}

async function profileOf(player: Player) {
	const res = await request.get('/me').set('Authorization', `Bearer ${player.token}`);
	return res.body.user;
}

function demoMatch(player: Player | null, body: unknown) {
	const req = request.post('/dev/demo-match');
	if (player) req.set('Authorization', `Bearer ${player.token}`);
	return req.send(body);
}

describe('demo matches with DEV_TOOLS on', () => {
	beforeEach(() => {
		process.env.DEV_TOOLS = 'true';
	});

	afterEach(() => {
		delete process.env.DEV_TOOLS;
	});

	it('raises a new player\'s rating from 50 to 66 on a demo win', async () => {
		const player = await signUp();
		await demoMatch(player, { won: true });

		expect((await profileOf(player)).rating).toBe(66);
	});

	it('lowers a new player\'s rating from 50 to 34 on a demo loss', async () => {
		const player = await signUp();
		await demoMatch(player, { won: false });

		expect((await profileOf(player)).rating).toBe(34);
	});

	it('counts a demo win as a win', async () => {
		const player = await signUp();
		await demoMatch(player, { won: true });

		expect((await profileOf(player)).wins).toBe(1);
	});

	it('counts a demo loss as a loss', async () => {
		const player = await signUp();
		await demoMatch(player, { won: false });

		expect((await profileOf(player)).losses).toBe(1);
	});

	it('adds the demo match to the player\'s recent matches', async () => {
		const player = await signUp();
		await demoMatch(player, { won: true });

		expect((await profileOf(player)).recentMatches.map((match: { result: string }) => match.result)).toEqual(['W']);
	});

	it('answers with the player\'s updated account', async () => {
		const player = await signUp();
		const res = await demoMatch(player, { won: true });

		expect(res.body.user.rating).toBe(66);
	});

	it('returns 400 when won isn\'t true or false', async () => {
		const res = await demoMatch(await signUp(), { won: 'yes' });

		expect(res.status).toBe(400);
	});

	it('returns 401 without a login token', async () => {
		const res = await demoMatch(null, { won: true });

		expect(res.status).toBe(401);
	});
});

describe('demo matches with DEV_TOOLS off', () => {
	it('returns 404', async () => {
		const res = await demoMatch(await signUp(), { won: true });

		expect(res.status).toBe(404);
	});

	it('changes nothing', async () => {
		const player = await signUp();
		await demoMatch(player, { won: true });

		expect((await profileOf(player)).rating).toBe(50);
	});
});
