import type { GameState, Grading, TeamId } from './types';

export const GAME_DURATION_MS = 20 * 60 * 1000;

export const TEAMS: readonly TeamId[] = ['a', 'b'];

export const MATCH_FORMAT = {
	questionsPerPlayer: 3, // how many questions each player is given to play
	bansPerTeam: 1, // how many questions each team votes off
	mediumEvery: 3, // one question in every three is Medium, rounded down
	banWindowMs: 15_000, // how long the votes stay open
	banRevealMs: 3_000, // how long the bans are shown before the match moves on
	pickWindowMs: 30_000, // how long the picks stay open
	joinWaitMs: 5_000, // how long a new game waits for its players before the bans start anyway
} as const;

export function matchPlan(teamSize: number) {
	const played = MATCH_FORMAT.questionsPerPlayer * teamSize;
	const bans = MATCH_FORMAT.bansPerTeam * TEAMS.length;
	const poolSize = played + bans;
	const medium = Math.floor(poolSize / MATCH_FORMAT.mediumEvery);
	return { played, bans, poolSize, medium, easy: poolSize - medium };
}

export const CODE_SERVICE_URL = process.env.CODE_SERVICE_URL ?? 'http://localhost:4001';

const games = new Map<string, GameState>();
const createdListeners = new Set<(_game: GameState) => void>();

export function findGame(gameId: string): GameState | undefined {
	return games.get(gameId);
}

export function forgetGame(gameId: string): void {
	games.delete(gameId);
}

export function registerGame(game: GameState): void {
	games.set(game.gameId, game);
	for (const listener of createdListeners) listener(game);
}

// Lets the socket server start each new game's timers. Returns an unsubscribe.
export function onGameCreated(listener: (_game: GameState) => void): () => void {
	createdListeners.add(listener);
	return () => createdListeners.delete(listener);
}

// Everyone on one team, left or not: a player who has left still holds their
// place on the roster, and still counts towards their team's vote (US-8-T-1).
export const teamRoster = (game: GameState, team: TeamId) =>
	[...game.players.values()].filter((player) => player.team === team);

// How many players each team has. Every match is an even split, so this is the
// team size the match format is sized from.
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


export async function gradeSubmission(questionId: number, code: string): Promise<Grading> {
	const response = await fetch(`${CODE_SERVICE_URL}/solution/${questionId}`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ code }),
	});
	if (!response.ok) throw new Error(`CodeService answered ${response.status}`);
	return response.json() as Promise<Grading>;
}
