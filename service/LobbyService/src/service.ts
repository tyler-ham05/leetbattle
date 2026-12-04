import { authenticateToken } from './auth';
import type { AuthenticatedUser } from './auth';
import type { NextFunction, Request, Response } from 'express';

export function getHealth(_req: Request, res: Response): void {
	res.json({ service: 'lobby-service', status: 'ok' });
}

// Lobbies page: who can join a hosted lobby. "public" lobbies show in GET
// /lobbies; "code" ones (the default, as before) are reached by code only.
export type LobbyVisibility = 'public' | 'code';
const VISIBILITIES: LobbyVisibility[] = ['public', 'code'];

export interface HostLobbyDeps {
	roomOf: (_userId: string) => unknown;
	createRoom: (_visibility: LobbyVisibility) => { code: string; lobby: { addHost: (_userId: string, _displayName: string) => Promise<void> } } | undefined;
}

export function createHostLobby(deps: HostLobbyDeps) {
	return async function hostLobby(req: Request, res: Response, next: NextFunction): Promise<void> {
		try {
			let user: AuthenticatedUser;
			try {
				user = await authenticateToken(req.headers.authorization?.replace(/^Bearer /, ''));
			} catch {
				res.status(401).json({ error: 'unauthorized' });
				return;
			}
			// No body (the home page's Host Lobby) keeps today's code-only lobby.
			const visibility: unknown = req.body?.visibility ?? 'code';
			if (!VISIBILITIES.includes(visibility as LobbyVisibility)) {
				res.status(400).json({ error: 'bad-visibility' });
				return;
			}
			// Already in a lobby: the answer names it so the player can rejoin it.
			// `replace: true` leaves it first, so they can host a new one.
			const current = deps.roomOf(user.id) as { code?: string; lobby?: { leave?: (_userId: string) => Promise<unknown> } } | undefined;
			if (current) {
				if (req.body?.replace !== true) {
					res.status(409).json({ error: 'already-in-lobby', code: current.code });
					return;
				}
				await current.lobby?.leave?.(user.id);
			}
			const room = deps.createRoom(visibility as LobbyVisibility);
			if (!room) {
				res.status(503).json({ error: 'no-free-code' });
				return;
			}
			await room.lobby.addHost(user.id, user.email.split('@')[0].slice(0, 24));
			res.status(201).json({ code: room.code });
		} catch (err) {
			next(err);
		}
	};
}

// US-9-T-2: a lobby code is always four alphanumeric characters; anything
// else can never belong to a lobby, so it is refused before any lookup.
const JOIN_CODE_SHAPE = /^[A-Za-z0-9]{4}$/;

export interface GetJoinLobbyDeps {
	lobbyExists: (_code: string) => boolean;
}

export function createGetJoinLobby(deps: GetJoinLobbyDeps) {
	return function getJoinLobby(req: Request, res: Response, next: NextFunction): void {
		try {
			const { code } = req.params;
			if (!JOIN_CODE_SHAPE.test(code)) {
				res.status(400).json({ error: 'malformed-code' });
				return;
			}
			if (!deps.lobbyExists(code)) {
				res.status(404).json({ error: 'unknown-lobby' });
				return;
			}
			res.status(200).json({ code });
		} catch (err) {
			next(err);
		}
	};
}

// Lobbies page: one public lobby as GET /lobbies lists it.
export interface ListedLobby {
	code: string;
	host: string;
	teamSize: number;
	playerCount: number;
	seats: number;
	teamA: number;
	teamB: number;
}

export interface ListLobbiesDeps {
	openLobbies: () => ListedLobby[];
}

// GET /lobbies: the open public lobbies, for signed-in players only.
export function createListLobbies(deps: ListLobbiesDeps) {
	return async function listLobbies(req: Request, res: Response, next: NextFunction): Promise<void> {
		try {
			try {
				await authenticateToken(req.headers.authorization?.replace(/^Bearer /, ''));
			} catch {
				res.status(401).json({ error: 'unauthorized' });
				return;
			}
			res.json({ lobbies: deps.openLobbies() });
		} catch (err) {
			next(err);
		}
	};
}
