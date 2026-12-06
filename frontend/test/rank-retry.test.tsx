// After a ladder game the page asks for the player's new rating until it is
// there, and says so when it never arrives. Pseudocode: test/submit-pane-test-pseudo.md.
// The game socket, auth context and router are mocked; nothing reaches a service.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { fakeUser, jsonResponse, makeProblem, stubFetch } from './helpers';

const mocks = vi.hoisted(() => ({
	user: null as unknown,
	refresh: vi.fn(),
	useGameSocket: vi.fn(),
	push: vi.fn(),
}));

vi.mock('@monaco-editor/react', () => ({
	default: ({ value }: { value: string }) => <textarea data-testid="monaco" value={value} readOnly />,
}));
vi.mock('socket.io-client', () => ({ io: vi.fn() }));
vi.mock('next/navigation', () => ({
	useRouter: () => ({ push: mocks.push, replace: vi.fn() }),
	useParams: () => ({ gameId: 'game-1' }),
}));
vi.mock('../app/login/context', () => ({
	useAuth: () => ({ user: mocks.user, isLoading: false, refresh: mocks.refresh }),
}));
vi.mock('../app/game/socket-context', () => ({
	GameSocketProvider: ({ children }: { children: React.ReactNode }) => children,
	useGameSocket: () => mocks.useGameSocket(),
}));
// The game was opened from the Ladder in this tab.
vi.mock('../app/_shared/ladder-games', () => ({ isLadderGame: () => true, markLadderGame: vi.fn() }));

import GamePage from '../app/game/[gameId]/page';

const pool = [{ taskId: 'two-sum', questionId: 1, difficulty: 'Easy', topics: [], votes: [], pickedBy: { a: null, b: null } }];
const roster = [
	{ userId: 'u1', displayName: 'Ada', team: 'a', connected: true },
	{ userId: 'u4', displayName: 'Alan', team: 'b', connected: true },
];
const MESSAGE = /Rank update unavailable/;

// The ladder game is over: team a won. `recentMatches` is what GET /me knows.
function endedGame(recentMatches: unknown[]) {
	mocks.user = { ...fakeUser, id: 'u1', recentMatches };
	mocks.useGameSocket.mockReturnValue({
		socket: { connected: true, emit: vi.fn(), on: vi.fn(), off: vi.fn() },
		connected: false,
		game: {
			gameId: 'game-1', phase: 'playing', startedAt: Date.now(), secondsRemaining: 0,
			scores: { a: 1, b: 0 }, problemPool: pool, players: roster,
			forfeitVotes: { a: 0, b: 0 }, solved: { a: ['two-sum'], b: [] },
		},
		result: { winner: 'a', reason: 'time' },
		error: null, connect: vi.fn(), clearError: vi.fn(), forfeit: vi.fn(), ban: vi.fn(),
		pick: vi.fn(), unpick: vi.fn(), submit: vi.fn(), shareCode: vi.fn(), teammateCode: {},
	});
}

const THIS_GAME = { gameId: 'game-1', result: 'W', change: 20, ratingAfter: 70, teamSize: 1 };

beforeEach(() => {
	vi.useFakeTimers();
	mocks.refresh.mockReset();
	mocks.push.mockReset();
	stubFetch((url) => jsonResponse(makeProblem(Number(url.split('/').pop()), 'Easy')));
});
afterEach(() => {
	cleanup();
	vi.useRealTimers();
});

describe('the rating change after a ladder game', () => {
	it('reloads the player when the game ends and the match is not there yet', () => {
		endedGame([]);
		render(<GamePage />);
		expect(mocks.refresh).toHaveBeenCalledTimes(1);
	});

	it('does not reload when this game is already in the recent matches', () => {
		endedGame([THIS_GAME]);
		render(<GamePage />);
		act(() => {
			vi.advanceTimersByTime(3000);
		});
		expect(mocks.refresh).not.toHaveBeenCalled();
	});

	it('reloads the player again a second later while the match is not there yet', () => {
		endedGame([]);
		render(<GamePage />);
		act(() => {
			vi.advanceTimersByTime(1000);
		});
		expect(mocks.refresh).toHaveBeenCalledTimes(2);
	});

	it('says the rank update is unavailable when the rating change never arrives', () => {
		endedGame([]);
		render(<GamePage />);
		act(() => {
			vi.advanceTimersByTime(5000);
		});
		expect(screen.getByText(MESSAGE)).toBeTruthy();
	});

	it('does not say it before the tries run out', () => {
		endedGame([]);
		render(<GamePage />);
		act(() => {
			vi.advanceTimersByTime(1500);
		});
		expect(screen.queryByText(MESSAGE)).toBeNull();
	});

	// UI fixes: the result (Victory / Defeat) shows first; the rank update comes after its countdown.
	it('keeps the result screen up before the countdown ends', () => {
		endedGame([THIS_GAME]);
		render(<GamePage />);
		act(() => {
			vi.advanceTimersByTime(5000);
		});
		expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull();
	});

	it('shows the rank update once the countdown ends', () => {
		endedGame([THIS_GAME]);
		render(<GamePage />);
		act(() => {
			vi.advanceTimersByTime(8000);
		});
		expect(screen.getByRole('button', { name: 'Continue' })).toBeTruthy();
	});

	it('opens the Ladder after the countdown when the rating change never arrived', () => {
		endedGame([]);
		render(<GamePage />);
		act(() => {
			vi.advanceTimersByTime(8000);
		});
		expect(mocks.push).toHaveBeenCalledWith('/ladder');
	});

	it('does not say it when the rating change is there', () => {
		endedGame([THIS_GAME]);
		render(<GamePage />);
		act(() => {
			vi.advanceTimersByTime(5000);
		});
		expect(screen.queryByText(MESSAGE)).toBeNull();
	});
});
