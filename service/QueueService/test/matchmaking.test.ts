// US-7-T-4: the matchmaking rules on their own (src/utils/matchmaking.ts).
//  - A party of a 1500 and a 100 should have an MMR of 1150 (average + half the gap to the highest)
//  - A party of one should have its player's rating as its MMR
//  - A party whose members have the same rating should have that rating as its MMR
//  - Up to 15 seconds of waiting, the rating window should be ±100
//  - From 15 seconds, the window should be ±200
//  - From 30 seconds, the window should be ±400
// The league cap counts tiers (Bronze, Silver, Gold, Platinum, Diamond), not
// the divisions inside them:
//  - Bronze I and Bronze III should be 0 tiers apart
//  - Bronze I and Silver I should be 1 tier apart
//  - Bronze III and Gold I should be 2 tiers apart
//  - Bronze I and Platinum I should be 3 tiers apart
//  - Platinum III and Diamond should be 1 tier apart
//  - A league QueueService doesn't know should count as Bronze
import { describe, expect, it } from 'vitest';
import { partyMmr, ratingWindow, tierGap } from '../src/utils/matchmaking';

describe('a party\'s MMR', () => {
	it('is the average plus half the gap to the highest member', () => {
		expect(partyMmr([1500, 100])).toBe(1150);
	});

	it('is the player\'s rating for a party of one', () => {
		expect(partyMmr([700])).toBe(700);
	});

	it('is that rating when every member has the same one', () => {
		expect(partyMmr([500, 500, 500])).toBe(500);
	});
});

describe('the rating window', () => {
	it('is ±100 at the start', () => {
		expect(ratingWindow(0)).toBe(100);
	});

	it('is still ±100 just before 15 seconds', () => {
		expect(ratingWindow(14_999)).toBe(100);
	});

	it('is ±200 from 15 seconds', () => {
		expect(ratingWindow(15_000)).toBe(200);
	});

	it('is still ±200 just before 30 seconds', () => {
		expect(ratingWindow(29_999)).toBe(200);
	});

	it('is ±400 from 30 seconds', () => {
		expect(ratingWindow(30_000)).toBe(400);
	});
});

describe('how many tiers apart two players are', () => {
	it('counts two divisions of the same tier as 0 apart', () => {
		expect(tierGap('Bronze I', 'Bronze III')).toBe(0);
	});

	it('counts Bronze and Silver as 1 apart', () => {
		expect(tierGap('Bronze I', 'Silver I')).toBe(1);
	});

	it('counts Bronze and Gold as 2 apart', () => {
		expect(tierGap('Bronze III', 'Gold I')).toBe(2);
	});

	it('counts Bronze and Platinum as 3 apart', () => {
		expect(tierGap('Bronze I', 'Platinum I')).toBe(3);
	});

	it('counts Platinum III and Diamond as 1 apart', () => {
		expect(tierGap('Platinum III', 'Diamond')).toBe(1);
	});

	it('counts a league it doesn\'t know as Bronze', () => {
		expect(tierGap('Mythic', 'Silver II')).toBe(1);
	});
});
