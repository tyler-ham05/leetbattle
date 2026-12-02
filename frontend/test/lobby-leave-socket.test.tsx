// US-10 UI fixes: leaving a lobby and a lobby closing under the player
// (pseudocode: test/us-10-ui-fixes-test-pseudo.md, "Leaving a lobby").
//
// These render a small consumer inside the real LobbySocketProvider, with
// socket.io-client replaced by a fake, so a test can fire server events by
// hand and read what the context makes of them.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { fakeUser } from './helpers';

const socketMocks = vi.hoisted(() => ({ io: vi.fn() }));

vi.mock('socket.io-client', () => ({ io: (...args: unknown[]) => socketMocks.io(...args) }));
vi.mock('../app/login/context', () => ({ useAuth: () => ({ user: fakeUser, isLoading: false }) }));

import { LobbySocketProvider, useLobbySocket } from '../app/lobby/socket-context';

type Handler = (_payload: unknown) => void;

// A stand-in for a socket.io-client Socket that records its handlers.
function fakeSocket() {
	const handlers = new Map<string, Handler[]>();
	const socket = {
		connected: true,
		on: vi.fn((event: string, handler: Handler) => {
			handlers.set(event, [...(handlers.get(event) ?? []), handler]);
			return socket;
		}),
		connect: vi.fn(),
		disconnect: vi.fn(),
		emit: vi.fn(),
	};
	const fire = (event: string, payload?: unknown) => {
		for (const handler of handlers.get(event) ?? []) handler(payload);
	};
	return { socket, fire };
}

let sockets: ReturnType<typeof fakeSocket>[];

// Shows what the context holds, and has buttons to connect to two lobbies and to leave.
function Consumer() {
	const { lobby, closed, connect, leave } = useLobbySocket();
	return (
		<div>
			<span data-testid="lobby">{lobby ? 'has-lobby' : 'no-lobby'}</span>
			<span data-testid="closed">{String(closed)}</span>
			<button onClick={() => connect('AAAA')}>connect AAAA</button>
			<button onClick={() => connect('BBBB')}>connect BBBB</button>
			<button onClick={leave}>leave</button>
		</div>
	);
}

const LOBBY_STATE = { players: [], playerCount: 0, readyCount: 0, canReady: false, readyToStart: false, countdownSecondsRemaining: null, teamSize: 3, hostId: null };

// Connects to AAAA and returns its fake socket.
function openLobby() {
	render(<LobbySocketProvider><Consumer /></LobbySocketProvider>);
	act(() => screen.getByRole('button', { name: 'connect AAAA' }).click());
	return sockets[0];
}

beforeEach(() => {
	vi.clearAllMocks();
	sockets = [];
	socketMocks.io.mockImplementation(() => {
		const fake = fakeSocket();
		sockets.push(fake);
		return fake.socket;
	});
	localStorage.setItem('authToken', 'token-1');
});
afterEach(() => {
	cleanup();
	localStorage.clear();
});

describe('leave()', () => {
	it('tells LobbyService the player is leaving', () => {
		const lobby = openLobby();
		act(() => screen.getByRole('button', { name: 'leave' }).click());
		expect(lobby.socket.emit).toHaveBeenCalledWith('lobby:leave');
	});

	it('drops the lobby socket', () => {
		const lobby = openLobby();
		act(() => screen.getByRole('button', { name: 'leave' }).click());
		expect(lobby.socket.disconnect).toHaveBeenCalled();
	});

	it('forgets the lobby it was showing', () => {
		const lobby = openLobby();
		act(() => lobby.fire('lobby:state', LOBBY_STATE));
		act(() => screen.getByRole('button', { name: 'leave' }).click());
		expect(screen.getByTestId('lobby').textContent).toBe('no-lobby');
	});

	// Coming back to the same code must open a fresh socket, not reuse the old one.
	it('opens a new socket when the player connects to the same lobby again', () => {
		openLobby();
		act(() => screen.getByRole('button', { name: 'leave' }).click());
		act(() => screen.getByRole('button', { name: 'connect AAAA' }).click());
		expect(sockets).toHaveLength(2);
	});
});

describe('a lobby closed by LobbyService', () => {
	it('is reported as closed when the server drops the socket and no match started', () => {
		const lobby = openLobby();
		act(() => lobby.fire('disconnect', 'io server disconnect'));
		expect(screen.getByTestId('closed').textContent).toBe('true');
	});

	// LobbyService also drops the socket when a match starts: that is not a closed lobby.
	it('is not reported as closed when the socket is dropped because the match started', () => {
		const lobby = openLobby();
		act(() => lobby.fire('lobby:game-started', { gameId: 'g1' }));
		act(() => lobby.fire('disconnect', 'io server disconnect'));
		expect(screen.getByTestId('closed').textContent).toBe('false');
	});

	// A network blip reconnects by itself and must not send the player home.
	it('is not reported as closed when the connection merely drops', () => {
		const lobby = openLobby();
		act(() => lobby.fire('disconnect', 'transport close'));
		expect(screen.getByTestId('closed').textContent).toBe('false');
	});
});

describe('connecting to another lobby', () => {
	it('clears what the previous lobby showed', () => {
		const lobby = openLobby();
		act(() => lobby.fire('lobby:state', LOBBY_STATE));
		act(() => screen.getByRole('button', { name: 'connect BBBB' }).click());
		expect(screen.getByTestId('lobby').textContent).toBe('no-lobby');
	});
});
