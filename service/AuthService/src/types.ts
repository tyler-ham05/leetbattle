import type { Request } from 'express';
import type { TeamId } from './utils/rating';

export interface AuthedRequest extends Request {
	userId?: string;
	userEmail?: string;
}

export interface UserRow {
	id: string;
	email: string;
	password_hash: string;
	name: string | null;
	email_verified: boolean;
	created_at: Date;
	rating: number;
	games_played: number | null;
	games_won: number | null;
	games_lost: number;
	// US-7-T-4: added by prepareDatabase on a database from before it.
	games_drawn?: number;
	icon: string;
	description: string;
	picture: Buffer | null;
	picture_type: string | null;
}

export interface MatchRow {
	game_id: string;
	result: 'W' | 'L' | 'D';
	change: number;
	rating_after: number;
	team_size: number;
	played_at: Date;
}

export interface ReportedPlayer {
	userId: string;
	team: TeamId;
	partyId?: string;
}
