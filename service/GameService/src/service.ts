import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import { pool } from './db';
import { authenticateToken } from './auth';

export const GAME_DURATION_MS = 20 * 60 * 1000;

export type TeamId = 'a' | 'b';

export const TEAMS: readonly TeamId[] = ['a', 'b'];

export const MATCH_FORMAT = {
	questionsPerPlayer: 3,
	bansPerTeam: 1,
	mediumEvery: 3,
	banWindowMs: 15_000,
	banRevealMs: 3_000,
	pickWindowMs: 30_000,
	joinWaitMs: 5_000,
} as const;

export function matchPlan(teamSize: number) {
	const played = MATCH_FORMAT.questionsPerPlayer * teamSize;
	const bans = MATCH_FORMAT.bansPerTeam * TEAMS.length;
	const poolSize = played + bans;
	const medium = Math.floor(poolSize / MATCH_FORMAT.mediumEvery);
	return { played, bans, poolSize, medium, easy: poolSize - medium };
}
const CODE_SERVICE_URL = process.env.CODE_SERVICE_URL ?? 'http://localhost:4001';
const gameSocketUrl = () => process.env.GAME_SOCKET_URL ?? 'http://localhost:4004';

const readyPlayerSchema = z.object({
	userId: z.uuid(),
	displayName: z.string().trim().min(1).max(24),
	team: z.enum(['a', 'b']),
	partyId: z.string().min(1).max(64).optional(),
});

const startGameBodySchema = z.object({
	players: z.array(readyPlayerSchema).min(2).max(6),
}).refine(
	(body) => body.players.filter((player) => player.team === 'a').length * 2 === body.players.length,
	{ message: 'players must be split evenly across team a and team b' },
);

export interface TeamChatMessage {
	id: string;
	userId: string;
	displayName: string;
	team: TeamId;
	text: string;
	sentAt: string;
}

export interface PoolProblem {
	taskId: string;
	questionId: number;
	difficulty: string;
	topics: string[];
}

export interface BannedProblem {
	problem: PoolProblem;
	team: TeamId;
	position: number;
}

export interface EditorTab {
	id: string;
	name: string;
	code: string;
}

export interface Workspace {
	tabs: EditorTab[];
	activeTabId: string;
}

export interface GamePlayerState {
	userId: string;
	displayName: string;
	team: TeamId;
	connected: boolean;
	left: boolean;
	partyId?: string;
}

export type GamePhase = 'waiting' | 'banning' | 'picking' | 'playing' | 'ended';

export interface GameState {
	gameId: string;
	phase: GamePhase;
	startedAt: number | null;
	scores: Record<TeamId, number>;
	players: Map<string, GamePlayerState>;
	problemPool: PoolProblem[];
	banVotes: Map<string, number>;
	bannedProblems: BannedProblem[];
	voteLocked: Set<string>;
	banEndsAt: number | null;
	picks: Map<string, number[]>;
  banRevealEndsAt: number | null;
	pickEndsAt: number | null;
	selections: Map<string, string>;
	workspaces: Map<string, Map<number, Workspace>>;
	forfeitVotes: Record<TeamId, Set<string>>;
	solved: Record<TeamId, Set<string>>;
	bestScore: Record<TeamId, Map<string, number>>;
	bestTests: Record<TeamId, Map<string, { passed: number; total: number }>>;
	submitting: Record<TeamId, boolean>;
	cooldownUntil: Record<TeamId, number>;
	lastChatAt: Map<string, number>;
	chat: Record<TeamId, TeamChatMessage[]>;
	timers: {
		join?: NodeJS.Timeout;
		ban?: NodeJS.Timeout;
		banReveal?: NodeJS.Timeout;
		pick?: NodeJS.Timeout;
		end?: NodeJS.Timeout;
		leave: Map<string, NodeJS.Timeout>;
	};
}

const games = new Map<string, GameState>();
const createdListeners = new Set<(_game: GameState) => void>();

export function findGame(gameId: string): GameState | undefined {
	return games.get(gameId);
}

export function forgetGame(gameId: string): void {
	games.delete(gameId);
}

export function onGameCreated(listener: (_game: GameState) => void): () => void {
	createdListeners.add(listener);
	return () => createdListeners.delete(listener);
}

export const teamRoster = (game: GameState, team: TeamId) =>
	[...game.players.values()].filter((player) => player.team === team);

export const teamSizeOf = (game: GameState) => game.players.size / TEAMS.length;

function votesFor(game: GameState, questionId: number, team: TeamId) {
	return teamRoster(game, team)
		.filter((player) => game.banVotes.get(player.userId) === questionId)
		.map((player) => ({ userId: player.userId, displayName: player.displayName }));
}

function pickedBy(game: GameState, questionId: number): Record<TeamId, { userId: string; displayName: string; team: TeamId } | null> {
	const result: Record<TeamId, { userId: string; displayName: string; team: TeamId } | null> = { a: null, b: null };
	for (const [userId, picked] of game.picks) {
		if (!picked.includes(questionId)) continue;
		const player = game.players.get(userId);
		if (player) result[player.team] = { userId, displayName: player.displayName, team: player.team };
	}
	return result;
}

const secondsUntil = (time: number) => Math.max(0, Math.ceil((time - Date.now()) / 1000));

function questionPointsOf(game: GameState, team: TeamId) {
	const points: Record<string, { points: number; passed: number; total: number }> = {};
	for (const [taskId, best] of game.bestScore[team]) {
		const tests = game.bestTests[team].get(taskId);
		if (tests) points[taskId] = { points: best, ...tests };
	}
	return points;
}

export function serializeGame(game: GameState, team: TeamId) {
	const plan = matchPlan(teamSizeOf(game));
	const roster = teamRoster(game, team);
	return {
		gameId: game.gameId,
		phase: game.phase,
		startedAt: game.startedAt,
		secondsRemaining: secondsUntil((game.startedAt ?? Date.now()) + GAME_DURATION_MS),
		banSecondsRemaining: game.banEndsAt === null ? 0 : secondsUntil(game.banEndsAt),
		pickSecondsRemaining: game.pickEndsAt === null ? 0 : secondsUntil(game.pickEndsAt),
		scores: game.scores,
		bans: {
			perTeam: MATCH_FORMAT.bansPerTeam,
			questionsInPlay: plan.played,
			votesCast: roster.filter((player) => game.banVotes.has(player.userId)).length,
			voters: roster.length,
			revealSecondsRemaining: game.banRevealEndsAt === null ? 0 : secondsUntil(game.banRevealEndsAt),
			banned: game.bannedProblems.map((banned) => ({ ...banned.problem, team: banned.team, position: banned.position })),
		},
		problemPool: game.problemPool.map((problem) => ({
			...problem,
			votes: votesFor(game, problem.questionId, team),
			pickedBy: pickedBy(game, problem.questionId),
		})),
		players: [...game.players.values()],
		forfeitVotes: { a: game.forfeitVotes.a.size, b: game.forfeitVotes.b.size },
		solved: { a: [...game.solved.a], b: [...game.solved.b] },
		questionPoints: { a: questionPointsOf(game, 'a'), b: questionPointsOf(game, 'b') },
	};
}

class HttpError extends Error {
	status: number;

	constructor(status: number, message: string) {
		super(message);
		this.status = status;
	}
}

async function fetchProblemPool(teamSize: number): Promise<PoolProblem[]> {
	const plan = matchPlan(teamSize);
	const unavailable = new HttpError(502, 'could not load the problem pool from CodeService');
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

export async function createGame(req: Request, res: Response, next: NextFunction) {
	const body = startGameBodySchema.safeParse(req.body);
	if (!body.success) {
		return next(new HttpError(400, 'players must be 2 to 6 entries split evenly across teams a and b'));
	}
	const { players } = body.data;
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
		games.set(gameId, game);
		for (const listener of createdListeners) listener(game);

		const endsAt = Date.now() + MATCH_FORMAT.joinWaitMs + MATCH_FORMAT.banWindowMs
			+ MATCH_FORMAT.banRevealMs + MATCH_FORMAT.pickWindowMs + GAME_DURATION_MS;
		res.status(201).json({ gameId, endsAt });
	} catch (err) {
		next(err);
	}
}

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

export interface Grading {
	verdict: string;
	passed: number;
	total: number;
}

export async function gradeSubmission(questionId: number, code: string): Promise<Grading> {
	const response = await fetch(`${CODE_SERVICE_URL}/solution/${questionId}`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ code }),
	});
	if (!response.ok) throw new Error(`CodeService answered ${response.status}`);
	return response.json() as Promise<Grading>;
}
