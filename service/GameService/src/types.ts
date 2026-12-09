export interface AuthenticatedUser {
	id: string;
	email: string;
}

export type TeamId = 'a' | 'b';

// One accepted team chat message, as sent on `chat:message` and `chat:history`.
export interface TeamChatMessage {
	id: string;
	userId: string;
	displayName: string;
	team: TeamId;
	text: string;
	sentAt: string;
}

// One problem in a match's pool. game_problems saves only the task_id; the
// question_id is what CodeService's GET /problem/:questionId looks it up by,
// so the game page can load the full problem from the pool alone. topics are
// CodeService's tags: all the ban screen shows of a problem.
export interface PoolProblem {
	taskId: string;
	questionId: number;
	difficulty: string;
	topics: string[];
}

// One question a team voted off, as the ban reveal shows it: the question, the
// team that banned it (never who voted), and the place it had in the pool, so
// the ban screen can strike it through where it stood.
export interface BannedProblem {
	problem: PoolProblem;
	team: TeamId;
	position: number;
}

// One tab of a player's editor, as the practice editor keeps it.
export interface EditorTab {
	id: string;
	name: string;
	code: string;
}

// A player's editor for one question: their tabs and which one is open.
export interface Workspace {
	tabs: EditorTab[];
	activeTabId: string;
}

export interface GamePlayerState {
	userId: string;
	displayName: string;
	team: TeamId;
	connected: boolean;
	left: boolean; // dropped and didn't reconnect within the window (see src/server.ts)
	partyId?: string; // US-7-T-4: the player's ladder party, if any
}

// waiting: created, waiting for players to connect (the clock hasn't started)
// banning: every player votes for one problem and each team bans what it voted for most (the clock hasn't started)
// picking: every player picks one of the problems the bans left (the clock hasn't started)
// playing: the 20-minute clock is running on the problems left after banning (and picking)
// ended:   decided; about to be torn down
// US-8-T-1: every match bans, a 1v1 included, since its pool of 5 has to lose
// both bans to reach the 3 it plays. A 1v1 still skips "picking" and goes
// straight from the ban reveal to "playing": there is no teammate to
// coordinate a pick with (US-6-T-10).
export type GamePhase = 'waiting' | 'banning' | 'picking' | 'playing' | 'ended';

export interface GameState {
	gameId: string;
	phase: GamePhase;
	startedAt: number | null; // Date.now() when play began; used to compute time remaining
	scores: Record<TeamId, number>; // live counterpart of game.t1_score / t2_score
	players: Map<string, GamePlayerState>; // keyed by userId
	// Problems assigned to this game (task_ids saved in game_problems). All nine
	// until play starts, then only the ones the bans left.
	problemPool: PoolProblem[];
	// US-8-T-1: who voted for what during the ban phase. A player has at most
	// one vote and can move it until the window closes; the server tallies
	// these per team when it does.
	banVotes: Map<string, number>; // userId -> questionId that player voted for
	// The questions the teams voted off, kept only for the reveal: the match
	// state carries them while the ban screen shows them, then drops them.
	bannedProblems: BannedProblem[];
	// Players whose vote can no longer be moved: their reconnect window ran out
	// while the bans were going on, so the vote they left behind stands even if
	// they come back (US-8-T-1).
	voteLocked: Set<string>; // userIds
	banEndsAt: number | null; // Date.now() when the ban window runs out; null outside the ban phase
	picks: Map<string, number[]>; // userId -> questionIds exclusively assigned to that player (US-6-T-10, US-8-2)
  banRevealEndsAt: number | null;
	pickEndsAt: number | null; // Date.now() when the pick window runs out; null outside the pick phase
	selections: Map<string, string>; // userId -> task_id currently being worked (player_selections)
	// Every player's last-shared editor, kept so a player who joins or
	// reconnects mid-match can be shown their teammates' workspaces read only
	// (see "game:code:snapshot" in src/server.ts), not just live updates.
	workspaces: Map<string, Map<number, Workspace>>; // userId -> questionId -> workspace
	forfeitVotes: Record<TeamId, Set<string>>; // userIds on each team who chose to forfeit
	solved: Record<TeamId, Set<string>>; // task_ids each team has had accepted
	// The best points a team has reached on each problem (see pointsForSubmission
	// in src/server.ts): resubmitting only raises the team's score if it beats this.
	bestScore: Record<TeamId, Map<string, number>>; // task_id -> points
	// Match screens: the tests behind each best score, for the result screen.
	bestTests: Record<TeamId, Map<string, { passed: number; total: number }>>; // task_id -> tests
	// The per-team submit lock (see `game:submit` in src/server.ts): whether a
	// submission is being graded, and when the team may next submit.
	submitting: Record<TeamId, boolean>;
	cooldownUntil: Record<TeamId, number>;
	// When each player's last team chat message was accepted (see `chat:send`
	// in src/server.ts), so a player can send at most one message per second.
	lastChatAt: Map<string, number>; // userId -> Date.now()
	// Every accepted team chat message so far, per team, oldest first. Sent as
	// `chat:history` to a player who joins or reconnects (see src/server.ts).
	chat: Record<TeamId, TeamChatMessage[]>;
	// Server-side timers driving the match - all owned by src/server.ts.
	timers: {
		join?: NodeJS.Timeout; // ends the join wait
		ban?: NodeJS.Timeout; // ends the ban window
		banReveal?: NodeJS.Timeout; // ends the reveal of what each team banned
		pick?: NodeJS.Timeout; // ends the pick window
		end?: NodeJS.Timeout; // ends the match when the clock runs out
		leave: Map<string, NodeJS.Timeout>; // userId -> ends that player's reconnect window
	};
}

// CodeService's answer to POST /solution/:questionId.
export interface Grading {
	verdict: string;
	passed: number;
	total: number;
}
