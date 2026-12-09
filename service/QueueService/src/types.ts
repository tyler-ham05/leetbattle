import type { WindowStep } from './utils/matchmaking';

export interface AuthenticatedUser {
	id: string;
	email: string;
}

export type QueueMode = '1v1' | '2v2' | '3v3';

export interface QueuedPlayer {
	userId: string;
	displayName: string;
}

// One place in a queue: a solo player or a whole party, matched together.
export interface QueueEntry {
	members: QueuedPlayer[];
	// Who pressed join; the rest of a party can't queue it elsewhere meanwhile.
	queuedBy: string;
	// When it joined (ms): its rating window widens from here (US-7-T-4).
	joinedAt: number;
}

// A player's rating and league, from AuthService (US-7-T-4).
export interface Rated {
	rating: number;
	league: string;
}

export interface Party {
	partyId: string;
	members: QueuedPlayer[];
}

export interface ServiceOptions {
	origins?: string[];
	gameServiceUrl?: string;
	partyHoldMs?: number;
	// US-7-T-4: where ratings come from, the window steps and how often waiting
	// queues are looked at again (tests shorten the steps and the interval).
	authServiceUrl?: string;
	ratingWindows?: WindowStep[];
	recheckMs?: number;
}
