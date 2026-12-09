import { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { authenticateToken } from './utils/auth';
import { CODE_SERVICE_URL, GAME_DURATION_MS, MATCH_FORMAT, findGame, matchPlan, registerGame } from './service';
import { startGameBodySchema } from './schema';
import type { GameState, PoolProblem } from './types';

// Where clients open this service's WebSocket (US-6-T-8 hands it out so a
// player can rejoin). Read per request so a deployment can set it at start-up.
const gameSocketUrl = () => process.env.GAME_SOCKET_URL ?? 'http://localhost:4004';

class HttpError extends Error {
	status: number;

	constructor(status: number, message: string) {
		super(message);
		this.status = status;
	}
}

// The shared problem pool for a new match, sized by the match format (see
// matchPlan): the questions it plays plus one per ban, so 11/8/5 for a
// 3v3/2v2/1v1, a third of them Medium and the rest Easy. They come from
// CodeService's GET /problem?difficulty=&quantity= endpoint, and both teams
// draw from the same pool (see game_problems in sql/schema.sql).
// Any failure here (an error status, CodeService not answering at all, or
// fewer questions than the match needs) becomes a 502: it's an upstream
// problem rather than a bad request, and a short pool would quietly change
// every count the match is played on.
async function fetchProblemPool(teamSize: number): Promise<PoolProblem[]> {
	const plan = matchPlan(teamSize);
	const unavailable = new HttpError(502, 'could not load the problem pool from CodeService');
	// The fetch Response, not Express's Response imported at the top of this file.
	let responses: globalThis.Response[];
	try {
		responses = await Promise.all([
			fetch(`${CODE_SERVICE_URL}/problem?difficulty=Easy&quantity=${plan.easy}`),
			fetch(`${CODE_SERVICE_URL}/problem?difficulty=Medium&quantity=${plan.medium}`),
		]);
	} catch {
		throw unavailable;
	}
	if (responses.some((response) => !response.ok)) throw unavailable;
	const [easyProblems, mediumProblems] = await Promise.all(
		responses.map((response) => response.json() as Promise<{ task_id: string; question_id: number; difficulty: string; tags?: string[] }[]>),
	);
	const problems = [...easyProblems, ...mediumProblems];
	if (problems.length < plan.poolSize) throw unavailable;
	return problems.map((problem) => ({
		taskId: problem.task_id,
		questionId: problem.question_id,
		difficulty: problem.difficulty,
		topics: problem.tags ?? [],
	}));
}

// Saves the game, its players, their teams and its problem pool in one
// statement. Postgres applies a statement all-or-nothing, so if any part
// fails (e.g. the same player listed twice) no half-made game is left behind.
// The foreign keys between these tables are checked at the end of the
// statement, so writing parent and child rows together is allowed.
const SAVE_GAME_SQL = `
	WITH new_game AS (
		INSERT INTO game DEFAULT VALUES RETURNING game_id
	), roster AS (
		SELECT * FROM unnest($1::uuid[], $2::text[], $3::text[]) AS r(user_id, display_name, team)
	), new_players AS (
		INSERT INTO players (game_id, user_id, display_name)
		SELECT new_game.game_id, roster.user_id, roster.display_name FROM new_game, roster
	), new_teams AS (
		INSERT INTO player_teams (game_id, user_id, team)
		SELECT new_game.game_id, roster.user_id, roster.team FROM new_game, roster
	), new_problems AS (
		INSERT INTO game_problems (game_id, task_id)
		SELECT new_game.game_id, pool.task_id FROM new_game, unnest($4::text[]) AS pool(task_id)
	)
	SELECT game_id FROM new_game`;

export function getRoot(_req: Request, res: Response) {
	res.json({
		service: 'game-service',
		message: 'Hello from game-service',
	});
}

// Called once LobbyService's countdown fires (lobby:ready-for-match). Takes the
// ready players (1v1 to 3v3) + their teams, and:
//   - picks the shared problem pool from CodeService first, so nothing is
//     saved if that fails
//   - INSERTs the `game` row (started_at defaults to NOW(), ended_at stays null),
//     matching `players` / `player_teams` rows and `game_problems`, all in one
//     statement (see SAVE_GAME_SQL)
//   - creates the in-memory GameState for this game_id (scores, timer, picks)
//     and hands it to the socket server, which runs the join wait and the clock
// Responds with { gameId } so the frontend can navigate to /game/[gameId].
export async function createGame(req: Request, res: Response, next: NextFunction) {
	const body = startGameBodySchema.safeParse(req.body);
	if (!body.success) {
		return next(new HttpError(400, 'players must be 2 to 6 entries split evenly across teams a and b'));
	}
	const { players } = body.data;
	// Validated above to be an even split, so this is each team's size (1 to 3).
	const teamSize = players.filter((player) => player.team === 'a').length;

	try {
		const problemPool = await fetchProblemPool(teamSize);
		const gameResult = await pool.query<{ game_id: string }>(SAVE_GAME_SQL, [
			players.map((player) => player.userId),
			players.map((player) => player.displayName),
			players.map((player) => player.team),
			problemPool.map((problem) => problem.taskId),
		]);
		const gameId = gameResult.rows[0].game_id;

		const game: GameState = {
			gameId,
			phase: 'waiting',
			startedAt: null,
			scores: { a: 0, b: 0 },
			players: new Map(players.map((player) => [player.userId, { ...player, connected: false, left: false }])),
			problemPool,
			banVotes: new Map(),
			bannedProblems: [],
			voteLocked: new Set(),
			banEndsAt: null,
			banRevealEndsAt: null,
			picks: new Map(),
			pickEndsAt: null,
			selections: new Map(),
			workspaces: new Map(),
			forfeitVotes: { a: new Set(), b: new Set() },
			solved: { a: new Set(), b: new Set() },
			bestScore: { a: new Map(), b: new Map() },
			bestTests: { a: new Map(), b: new Map() },
			submitting: { a: false, b: false },
			cooldownUntil: { a: 0, b: 0 },
			lastChatAt: new Map(),
			chat: { a: [], b: [] },
			timers: { leave: new Map() },
		};
		registerGame(game);

		// US-9-T-1: the latest this match can end (every phase running its full
		// window), so LobbyService knows how long to hold the lobby's code.
		const endsAt = Date.now() + MATCH_FORMAT.joinWaitMs + MATCH_FORMAT.banWindowMs
			+ MATCH_FORMAT.banRevealMs + MATCH_FORMAT.pickWindowMs + GAME_DURATION_MS;
		res.status(201).json({ gameId, endsAt });
	} catch (err) {
		next(err);
	}
}

// Fetches a single game's current state for the /game/[gameId] page (initial
// load or reconnect after a dropped socket)
// US-6-T-8: the caller's own active match, with what the client needs to
// rejoin it. Only the logged-in player may look up their own match: the
// Bearer token must be valid (401) and belong to the :id asked about (403).
export async function getGame(req: Request, res: Response, next: NextFunction) {
	const { id: userId } = req.params;
	let callerId: string;
	try {
		callerId = (await authenticateToken(req.headers.authorization?.replace(/^Bearer /, ''))).id;
	} catch {
		return next(new HttpError(401, 'a valid login token is required'));
	}
	if (callerId !== userId) {
		return next(new HttpError(403, 'you can only look up your own match'));
	}
	try {
		const result = await pool.query<{ game_id: string }>(
			`SELECT game.game_id FROM game
			 JOIN players ON players.game_id = game.game_id
			 WHERE players.user_id = $1 AND game.ended_at IS NULL
			 ORDER BY game.started_at DESC`,
			[userId],
		);
		// A restart (e.g. a deploy) forgets the matches this service was running
		// but leaves their rows without an ended_at, and a socket can't join
		// those. Only a match still running here can be rejoined.
		const live = result.rows.find((row) => findGame(row.game_id));
		if (!live) {
			return next(new HttpError(404, 'no active game for that player'));
		}
		const gameId = live.game_id;
		res.json({ gameId, socketUrl: gameSocketUrl(), gameRoute: `/game/${gameId}` });
	} catch (err) {
		next(err);
	}
}
