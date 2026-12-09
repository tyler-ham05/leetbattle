// US-7-T-4: the ladder's matchmaking rules, kept apart from the socket code so
// they can be read (and tested) on their own.

// A step of the rating window: from `fromMs` of waiting, places within `range`
// rating of each other may be matched.
export interface WindowStep {
	fromMs: number;
	range: number;
}

// 0-15 s: ±100, 15-30 s: ±200, 30 s and on: ±400.
export const RATING_WINDOWS: WindowStep[] = [
	{ fromMs: 0, range: 100 },
	{ fromMs: 15_000, range: 200 },
	{ fromMs: 30_000, range: 400 },
];

// Players more than this many tiers apart are never in the same match: Bronze
// can meet Silver and Gold, but not Platinum or Diamond.
export const MAX_TIER_GAP = 2;

// AuthService's league tiers, lowest first (service/AuthService/src/utils/rating.ts).
// A league is a tier plus a division ("Gold II"); only the tier counts for the
// cap. QueueService gets each player's league from AuthService and never works
// it out from a rating.
const TIERS = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'];

// A party's MMR: the members' average plus half the gap to the highest member,
// so a high-rated player can't carry a low-rated party into easy matches.
// A solo player's is just their rating.
export function partyMmr(ratings: number[]): number {
	const average = ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
	return average + 0.5 * (Math.max(...ratings) - average);
}

// How far from its MMR a place may be matched, after waiting `waitedMs`.
export function ratingWindow(waitedMs: number, steps: WindowStep[] = RATING_WINDOWS): number {
	return steps.reduce((range, step) => (waitedMs >= step.fromMs ? step.range : range), steps[0].range);
}

// How many tiers apart two players' leagues are ("Bronze I" and "Silver III"
// are 1 apart; divisions don't count). A tier this list doesn't know counts
// as the lowest.
export function tierGap(a: string, b: string): number {
	const place = (league: string) => Math.max(0, TIERS.indexOf(league.split(' ')[0]));
	return Math.abs(place(a) - place(b));
}
