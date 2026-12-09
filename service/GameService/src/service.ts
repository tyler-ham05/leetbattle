import type { GameState, Grading, TeamId } from './types';

export const GAME_DURATION_MS = 20 * 60 * 1000;

// The two teams every match is played between.
export const TEAMS: readonly TeamId[] = ['a', 'b'];

// The whole match format in one place (US-8-T-1): every other count in a match
// is derived from these, so a later game mode changes the format here and
// nowhere else.
export const MATCH_FORMAT = {
	questionsPerPlayer: 3, // how many questions each player is given to play
	bansPerTeam: 1, // how many questions each team votes off
	mediumEvery: 3, // one question in every three is Medium, rounded down
	banWindowMs: 15_000, // how long the votes stay open
	banRevealMs: 3_000, // how long the bans are shown before the match moves on
	pickWindowMs: 30_000, // how long the picks stay open
	joinWaitMs: 5_000, // how long a new game waits for its players before the bans start anyway
} as const;

// What a match of this format needs, for a given team size: how many questions
// it plays, how many bans it holds, how big a pool that takes, and how that
// pool splits by difficulty. The pool is one question bigger per ban, so every
// team has one to vote off.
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

// The live state for a game this process started, if it is still running.
export function findGame(gameId: string): GameState | undefined {
	return games.get(gameId);
}

// Stops tracking a game once it has ended.
export function forgetGame(gameId: string): void {
	games.delete(gameId);
}

// Starts tracking a newly-created game and tells every onGameCreated listener
// about it, so the socket server can start its timers.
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

// The votes `team` has put on the question with `questionId`, as that team's
// own ban screen shows them. A vote never carries a team: a player is only
// ever sent their own team's votes.
function votesFor(game: GameState, questionId: number, team: TeamId) {
	return teamRoster(game, team)
		.filter((player) => game.banVotes.get(player.userId) === questionId)
		.map((player) => ({ userId: player.userId, displayName: player.displayName }));
}

// Who on each team has picked the problem with `questionId`, as the pick
// screen shows it (US-6-T-10). Each team picks independently from the same
// pool left after banning, so a problem can show up to one picker per team.
// A player may hold more than one problem (US-8-2), so this checks their
// whole list, not a single value.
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

// The wire form of a GameState for the `game:state` socket event, as the team
// receiving it sees the match: everything a client needs to render it, minus
// the server-only timers and the other team's votes. Each team gets its own
// copy, sent to its own room (see broadcastState in src/server.ts).
// One team's best points per question, keyed by task id, with the tests passed.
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
		// Everything the ban screen needs that isn't a question (US-8-T-1).
		// These counts come from the match format, so the client never works
		// them out from the pool's length or the number of players.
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
		// Match screens: each team's best points per question and the tests
		// behind them, for the result screen's breakdown. Both teams see both.
		questionPoints: { a: questionPointsOf(game, 'a'), b: questionPointsOf(game, 'b') },
	};
}

// Has CodeService grade a solution. Throws if CodeService fails or can't be
// reached, so the caller can refuse the submission.
export async function gradeSubmission(questionId: number, code: string): Promise<Grading> {
	const response = await fetch(`${CODE_SERVICE_URL}/solution/${questionId}`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ code }),
	});
	if (!response.ok) throw new Error(`CodeService answered ${response.status}`);
	return response.json() as Promise<Grading>;
}

// Invoked when CodeService reports a scored submission for a player in an
// active game. Inserts a `submissions` row, recomputes that team's score from
// the submission's points_awarded, and updates both the in-memory GameState
// and the `game.t1_score` / `t2_score` cache columns so they can't drift.
// Also broadcasts the new score to the game's socket.io room.
// export async function recordSubmission(req: Request, res: Response, next: NextFunction) {}
// export async function handleSubmission(req: Request, res:Response, next: NextFunction)

// Updates `player_selections` when a player switches which problem they're
// working on. Upserts the one active row per (game_id, user_id).
// export async function selectProblem(req: Request, res: Response, next: NextFunction) {}
// export async function

// Ending a game (setting `ended_at`, persisting final scores, tearing down the
// in-memory GameState and timers, and emitting "game:ended") is `endGame` in
// src/server.ts, since it's driven by the server-side timers and socket events.
