import { createHash } from 'node:crypto';
import { pool } from './db';
import { RateLimiter } from './utils/rate-limit';
import { cleanDescription, isIcon, pictureUrl } from './utils/profile';
import { leagueFor, leagueMinFor, nextLeagueFor } from './utils/rating';
import type { TeamId } from './utils/rating';
import type { MatchRow, UserRow } from './types';

// US-5-T-13: at most 3 reset emails an hour to one address.
export const resetEmails = new RateLimiter(3, 60 * 60_000);

export const RESET_TOKEN_MINUTES = 30;

// US-5-T-13: emails are compared and stored without regard to case or
// surrounding spaces, so "Ada@x.com " and "ada@x.com" are the same account.
export function normalizeEmail(email: string): string {
	return email.trim().toLowerCase();
}

// Only the hash of a reset token is stored, so a leaked table cannot be used to reset passwords.
export function hashResetToken(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}

// US-7-T-5: the player's last 10 matches, oldest first, for the profile's
// rating chart. One query per profile response.
export async function recentMatchesOf(userId: string) {
	const result = await pool.query<MatchRow>(
		`SELECT * FROM (
			SELECT id, game_id, result, change, rating_after, team_size, played_at FROM match_history
			WHERE user_id = $1 ORDER BY played_at DESC, id DESC LIMIT 10
		 ) recent ORDER BY played_at, id`,
		[userId],
	);
	return result.rows.map((row) => ({
		// Rank emblems: lets the game screen find the change from the match it just showed.
		gameId: row.game_id,
		result: row.result,
		change: row.change,
		ratingAfter: row.rating_after,
		teamSize: row.team_size,
		playedAt: row.played_at.toISOString(),
	}));
}

// US-7-T-5: what anyone signed in may see of a player (never their email).
export async function toPublicProfile(user: UserRow) {
	return {
		id: user.id,
		name: user.name,
		// What to show for the player: their name, or (like the lobby and queue) the
		// part of their email before the @. Never the whole email.
		displayName: user.name?.trim() || user.email.split('@')[0],
		icon: user.icon,
		description: user.description,
		picture: pictureUrl(user.picture, user.picture_type),
		createdAt: user.created_at,
		// US-7-T-1: the player's rating, league and match record.
		rating: user.rating,
		league: leagueFor(user.rating),
		leagueMin: leagueMinFor(user.rating),
		nextLeague: nextLeagueFor(user.rating),
		wins: user.games_won ?? 0,
		losses: user.games_lost,
		draws: user.games_drawn ?? 0,
		recentMatches: await recentMatchesOf(user.id),
	};
}

// The signed-in player's own profile: the public one plus their email.
export async function toPublicUser(user: UserRow) {
	return {
		...(await toPublicProfile(user)),
		email: user.email,
		emailVerified: user.email_verified,
	};
}

// The column changes a PATCH /account body asks for, or an error message.
export function accountChanges(body: Record<string, unknown>): Record<string, unknown> | string {
	const { name, icon, description } = body;
	if (name === undefined && icon === undefined && description === undefined) {
		return 'name, icon or description is required';
	}
	const changes: Record<string, unknown> = {};
	if (name !== undefined) {
		if (typeof name !== 'string' || name.trim().length === 0) return 'name is required';
		changes.name = name.trim();
	}
	if (icon !== undefined) {
		if (!isIcon(icon)) return 'icon must be one of the preset icons';
		changes.icon = icon;
	}
	if (description !== undefined) {
		const cleaned = cleanDescription(description);
		if (cleaned === null) return 'description must be at most 80 characters';
		changes.description = cleaned;
	}
	return changes;
}

export const isTeam = (value: unknown): value is TeamId => value === 'a' || value === 'b';
// A ladder party's id (US-7-T-4): optional, and text when given.
export const isPartyId = (value: unknown) => value === undefined || (typeof value === 'string' && value.length > 0 && value.length <= 64);
export const isUuid = (value: unknown) => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
