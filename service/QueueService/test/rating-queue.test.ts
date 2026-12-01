// US-7-T-4: matching ladder players on rating (QueueService).
// Acceptance criteria covered (docs/tasks/sprint-4/US-7-1-4.md):
//   1-5. players match within a rating window that widens from ±100 to ±200 (15 s)
//        to ±400 (30 s) of waiting, never more than two tiers apart (Bronze,
//        Silver, Gold, Platinum, Diamond; divisions don't count)
//   6-8. a party matches on its aggregate MMR; its own members can be any leagues
//     9. waiting players are matched as their windows widen, with no one joining
//    10. when more than one match is possible, the earliest are picked
//    11. if AuthService can't be reached, the player isn't queued and sees an error
//    14. the game request names each player's party
//
// AuthService is a stand-in (test/helpers.ts) reporting each player's rating
// and league, 50 / Bronze I unless setRating says otherwise. Each test runs a
// QueueService whose 15 s and 30 s steps are 150 ms and 300 ms, re-checked
// every 20 ms, so nothing waits for real seconds.
import { beforeEach, describe, expect, it } from 'vitest';
import type { Socket } from 'socket.io-client';
import {
	authServiceDown,
	authServiceFetch,
	connectPlayers,
	gameRequests,
	joinInOrder,
	joinQueue,
	joinUntilMatched,
	latestState,
	nextEvent,
	restartQueueService,
	setRating,
	settle,
} from './helpers';
import { formParty, queueParty } from './party-helpers';

// The rating windows, with the 15 s and 30 s steps at 150 ms and 300 ms.
const SECOND_STEP_MS = 150;
const THIRD_STEP_MS = 300;

beforeEach(async () => {
	await restartQueueService({
		ratingWindows: [{ fromMs: 0, range: 100 }, { fromMs: SECOND_STEP_MS, range: 200 }, { fromMs: THIRD_STEP_MS, range: 400 }],
		recheckMs: 20,
	});
});

// p-0 and p-1 at these ratings join the 1v1 queue, p-0 first.
async function oneVsOneAt(first: [number, string], second: [number, string]): Promise<Socket[]> {
	setRating('p-0', ...first);
	setRating('p-1', ...second);
	const players = await connectPlayers('p', 2);
	await joinInOrder(players, '1v1');
	return players;
}

describe('reading ratings from AuthService', () => {
	it('reads each joining player\'s rating from AuthService', async () => {
		const [player] = await connectPlayers('p', 1);
		await joinQueue(player, '1v1');

		expect(authServiceFetch.mock.calls.some(([url]) => String(url).endsWith('/users/p-0'))).toBe(true);
	});

	it('sends a rating-unavailable error when AuthService can\'t be reached', async () => {
		authServiceDown();
		const [player] = await connectPlayers('p', 1);
		const error = nextEvent<{ code: string }>(player, 'queue:error');
		player.emit('queue:join', '1v1');

		expect((await error).code).toBe('rating-unavailable');
	});

	it('does not queue a player when AuthService can\'t be reached', async () => {
		authServiceDown();
		const [player] = await connectPlayers('p', 1);
		const error = nextEvent(player, 'queue:error');
		player.emit('queue:join', '1v1');
		await error;
		await settle(50);

		expect(latestState(player)?.queue).toBeNull();
	});
});

describe('the rating window widens with waiting (criteria 1-5 and 9)', () => {
	it('matches two players within 100 of each other straight away', async () => {
		setRating('p-0', 50, 'Bronze I');
		setRating('p-1', 140, 'Bronze II');
		const players = await connectPlayers('p', 2);
		const matched = await joinUntilMatched(players, '1v1');

		expect(matched.length).toBe(2);
	});

	it('does not match two players 150 apart in the first step', async () => {
		await oneVsOneAt([100, 'Bronze II'], [250, 'Bronze III']);
		await settle(60);

		expect(gameRequests().length).toBe(0);
	});

	it('matches two players 150 apart once one has waited into the second step', async () => {
		await oneVsOneAt([100, 'Bronze II'], [250, 'Bronze III']);
		await settle(SECOND_STEP_MS + 100);

		expect(gameRequests().length).toBe(1);
	});

	it('does not match two players 300 apart in the second step', async () => {
		await oneVsOneAt([1000, 'Platinum I'], [1300, 'Platinum II']);
		await settle(SECOND_STEP_MS + 70);

		expect(gameRequests().length).toBe(0);
	});

	it('matches two players 300 apart once one has waited into the third step', async () => {
		await oneVsOneAt([1000, 'Platinum I'], [1300, 'Platinum II']);
		await settle(THIRD_STEP_MS + 100);

		expect(gameRequests().length).toBe(1);
	});

	it('never matches two players 500 apart', async () => {
		await oneVsOneAt([1000, 'Platinum I'], [1500, 'Platinum III']);
		await settle(THIRD_STEP_MS + 200);

		expect(gameRequests().length).toBe(0);
	});

	// Bronze and Silver are neighbouring tiers, so only the window decides:
	// 250 apart fits once one has waited into the third step.
	it('matches players in neighbouring tiers once the window allows', async () => {
		await oneVsOneAt([50, 'Bronze I'], [300, 'Silver I']);
		await settle(THIRD_STEP_MS + 100);

		expect(gameRequests().length).toBe(1);
	});
});

describe('parties match on their MMR (criteria 6-8)', () => {
	// p-0 + p-1 queue 2v2 as a party at these ratings, then p-2 and p-3 alone.
	async function partyAgainst(party: [number, string], solos: [number, string]): Promise<void> {
		setRating('p-0', ...party);
		setRating('p-1', ...party);
		setRating('p-2', ...solos);
		setRating('p-3', ...solos);
		const players = await connectPlayers('p', 4);
		await formParty(players.slice(0, 2));
		await queueParty(players[0], players.slice(0, 2), '2v2');
		await joinInOrder(players.slice(2), '2v2');
		await settle(60);
	}

	it('matches a party with players inside its window', async () => {
		await partyAgainst([500, 'Silver III'], [520, 'Silver III']);

		expect(gameRequests().length).toBe(1);
	});

	it('does not match a party with players outside its window', async () => {
		await partyAgainst([500, 'Silver III'], [650, 'Gold I']);

		expect(gameRequests().length).toBe(0);
	});

	// The example from the spec: MMR 537.75 against two 400s is 137.75 apart,
	// and Bronze I, Gold II and Silver II are all within one tier of each other.
	it('matches a party of a 700 and a 51 against two 400s once it has waited into the second step', async () => {
		setRating('p-0', 700, 'Gold II');
		setRating('p-1', 51, 'Bronze I');
		setRating('p-2', 400, 'Silver II');
		setRating('p-3', 400, 'Silver II');
		const players = await connectPlayers('p', 4);
		await formParty(players.slice(0, 2));
		await queueParty(players[0], players.slice(0, 2), '2v2');
		await joinInOrder(players.slice(2), '2v2');
		await settle(SECOND_STEP_MS + 100);

		expect(gameRequests().length).toBe(1);
	});

	// MMR 1512.5 is right next to 1500, but Bronze can't meet Platinum.
	it('never matches a party member against players more than two tiers away', async () => {
		setRating('p-0', 2000, 'Diamond');
		setRating('p-1', 50, 'Bronze I');
		setRating('p-2', 1500, 'Platinum III');
		setRating('p-3', 1500, 'Platinum III');
		const players = await connectPlayers('p', 4);
		await formParty(players.slice(0, 2));
		await queueParty(players[0], players.slice(0, 2), '2v2');
		await joinInOrder(players.slice(2), '2v2');
		await settle(THIRD_STEP_MS + 200);

		expect(gameRequests().length).toBe(0);
	});

	it('lets members of far-apart leagues queue together as a party', async () => {
		setRating('p-0', 50, 'Bronze I');
		setRating('p-1', 1000, 'Platinum I');
		const players = await connectPlayers('p', 2);
		await formParty(players);
		await queueParty(players[0], players, '2v2');

		expect(latestState(players[1])?.queue).toBe('2v2');
	});
});

describe('who gets picked (criterion 10)', () => {
	it('picks the earliest players who fit when more than one match is possible', async () => {
		setRating('p-0', 50, 'Bronze I');
		setRating('p-1', 1000, 'Platinum I');
		setRating('p-2', 60, 'Bronze I');
		const players = await connectPlayers('p', 3);
		await joinInOrder(players, '1v1');
		await settle(60);

		// p-1 is too far from both, so p-0 (first) is matched with p-2.
		expect(gameRequests()[0].map((player) => player.userId).sort()).toEqual(['p-0', 'p-2']);
	});
});

describe('the game request names each player\'s party (criterion 14)', () => {
	async function partyAndSolos() {
		const players = await connectPlayers('p', 4);
		await formParty(players.slice(0, 2));
		await queueParty(players[0], players.slice(0, 2), '2v2');
		await joinInOrder(players.slice(2), '2v2');
		await settle(60);
		return gameRequests()[0];
	}

	it('gives both party members the same party id', async () => {
		const request = await partyAndSolos();
		const ids = request.filter((player) => ['p-0', 'p-1'].includes(player.userId)).map((player) => player.partyId);

		expect(typeof ids[0] === 'string' && ids[0] === ids[1]).toBe(true);
	});

	it('gives solo players no party id', async () => {
		const request = await partyAndSolos();

		expect(request.filter((player) => ['p-2', 'p-3'].includes(player.userId)).every((player) => player.partyId === undefined)).toBe(true);
	});
});
