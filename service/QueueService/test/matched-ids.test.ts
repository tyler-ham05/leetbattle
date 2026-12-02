// Match screens: player ids on queue:matched, so the Ladder can show every
// seated player's rank. Pseudocode: test/matched-ids-test-pseudo.md.
import { describe, expect, it } from 'vitest';
import { connectPlayers, connectUser, joinQueue, joinUntilMatched, nextEvent, settle, gameServiceFetch, gameServiceResponse } from './helpers';
import type { MatchedPayload, QueueMode } from './helpers';
import { formParty, queueParty } from './party-helpers';

// connectUser's user ids are `<prefix>-<index>`, and its names `Player <userId>`.
const idOf = (prefix: string, index: number) => `${prefix}-${index}`;
const ids = (prefix: string, from: number, to: number) =>
	Array.from({ length: to - from }, (_, i) => idOf(prefix, from + i));

// Connects `count` players, joins them in order, and returns every matched payload (index = join order).
async function match(mode: QueueMode, count: number) {
	const players = await connectPlayers('p', count);
	return joinUntilMatched(players, mode);
}

describe('queue:matched player ids (match screens)', () => {
	describe('own team (yourTeamIds)', () => {
		it('1v1: the first player gets only their own user id', async () => {
			// Two players fill a 1v1; player 0 is team a alone.
			const matched = await match('1v1', 2);
			expect(matched[0].yourTeamIds).toEqual([idOf('p', 0)]);
		});

		it('2v2: a team-a player gets both team-a ids in queue order', async () => {
			// Players 0 and 1 are team a.
			const matched = await match('2v2', 4);
			expect(matched[0].yourTeamIds).toEqual(ids('p', 0, 2));
		});

		it('2v2: a team-b player gets both team-b ids in queue order', async () => {
			// Players 2 and 3 are team b; player 3 checks.
			const matched = await match('2v2', 4);
			expect(matched[3].yourTeamIds).toEqual(ids('p', 2, 4));
		});

		it('3v3: a team-a player gets all three team-a ids in queue order', async () => {
			const matched = await match('3v3', 6);
			expect(matched[0].yourTeamIds).toEqual(ids('p', 0, 3));
		});
	});

	describe('rivals (rivalIds)', () => {
		it('1v1: the first player gets the second player id as the only rival', async () => {
			const matched = await match('1v1', 2);
			expect(matched[0].rivalIds).toEqual([idOf('p', 1)]);
		});

		it('2v2: a team-a player gets both team-b ids in queue order', async () => {
			const matched = await match('2v2', 4);
			expect(matched[0].rivalIds).toEqual(ids('p', 2, 4));
		});

		it('2v2: a team-b player gets both team-a ids in queue order', async () => {
			const matched = await match('2v2', 4);
			expect(matched[3].rivalIds).toEqual(ids('p', 0, 2));
		});

		it('the receiving player own id does not appear in their rivalIds', async () => {
			const matched = await match('2v2', 4);
			expect(matched[0].rivalIds).not.toContain(idOf('p', 0));
		});
	});

	describe('ids line up with names', () => {
		it('2v2: yourTeamIds[i] belongs to the player named yourTeam[i]', async () => {
			// Every name is `Player <id>`, so rebuilding the names from the ids must give yourTeam.
			const matched = await match('2v2', 4);
			expect(matched[1].yourTeamIds?.map((id) => `Player ${id}`)).toEqual(matched[1].yourTeam);
		});

		it('2v2: rivalIds[i] belongs to the player named rivals[i]', async () => {
			const matched = await match('2v2', 4);
			expect(matched[1].rivalIds?.map((id) => `Player ${id}`)).toEqual(matched[1].rivals);
		});

		it('a party queued together gets each member own id, in the party order', async () => {
			// A party of two (q-0 leads) queues 2v2, then two solo players fill the match.
			const partyMembers = await connectPlayers('q', 2);
			await formParty(partyMembers);
			const matched = nextEvent<MatchedPayload>(partyMembers[0], 'queue:matched');
			await queueParty(partyMembers[0], partyMembers, '2v2');
			const solo = [await connectUser('s-0'), await connectUser('s-1')];
			await joinQueue(solo[0], '2v2');
			solo[1].emit('queue:join', '2v2');
			expect((await matched).yourTeamIds).toEqual(ids('q', 0, 2));
		});
	});

	describe('existing behaviour', () => {
		it('every matched player still gets yourTeam with the same names as before', async () => {
			const matched = await match('2v2', 4);
			expect(matched[0].yourTeam).toEqual(['Player p-0', 'Player p-1']);
		});

		it('every matched player still gets rivals with the same names as before', async () => {
			const matched = await match('2v2', 4);
			expect(matched[0].rivals).toEqual(['Player p-2', 'Player p-3']);
		});

		it('when GameService fails, no player receives queue:matched', async () => {
			// GameService answers 500, so the match is never made.
			gameServiceFetch.mockImplementation(() => Promise.resolve(gameServiceResponse(500, { error: 'boom' })));
			const players = await connectPlayers('f', 2);
			let received = 0;
			for (const player of players) player.on('queue:matched', () => { received += 1; });
			for (const player of players) player.emit('queue:join', '1v1');
			await settle();
			expect(received).toBe(0);
		});
	});
});
