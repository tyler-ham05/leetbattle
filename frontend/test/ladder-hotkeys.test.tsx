// Ladder hotkeys: 1, 2 and 3 pick the team size, Space plays and leaves.
// Pseudocode: test/ladder-hotkeys-test-pseudo.md. The queue socket is mocked.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeUser } from './helpers';

const mocks = vi.hoisted(() => ({ useQueueSocket: vi.fn(), emit: vi.fn(), connect: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock('../app/ladder/player-ranks', () => ({ usePlayerRanks: () => ({}) }));
vi.mock('../app/login/context', () => ({ useAuth: () => ({ user: fakeUser, isLoading: false }) }));
vi.mock('../app/ladder/socket-context', async (importOriginal) => ({
	...(await importOriginal<typeof import('../app/ladder/socket-context')>()),
	useQueueSocket: () => mocks.useQueueSocket(),
}));

import LadderPage from '../app/ladder/page';

type QueueMode = '1v1' | '2v2' | '3v3';

function setQueue(queue: QueueMode | null = null, context: Record<string, unknown> = {}) {
	mocks.useQueueSocket.mockReturnValue({
		socket: { connected: true, emit: mocks.emit },
		connected: true,
		queue: { queue, counts: { '1v1': 0, '2v2': 0, '3v3': 0 } },
		matched: null,
		party: null,
		error: null,
		connect: mocks.connect,
		...context,
	});
}

beforeEach(() => {
	vi.clearAllMocks();
	setQueue();
});
afterEach(() => cleanup());

describe('the 1, 2 and 3 keys pick the team size', () => {
	it('1 picks 1v1', async () => {
		render(<LadderPage />);
		await userEvent.keyboard('1');
		expect(screen.getByRole('button', { name: 'Team size 1v1' })).toBeTruthy();
	});

	it('3 picks 3v3', async () => {
		render(<LadderPage />);
		await userEvent.keyboard('3');
		expect(screen.getByRole('button', { name: 'Team size 3v3' })).toBeTruthy();
	});

	it('2 picks 2v2 after another size', async () => {
		render(<LadderPage />);
		await userEvent.keyboard('1');
		await userEvent.keyboard('2');
		expect(screen.getByRole('button', { name: 'Team size 2v2' })).toBeTruthy();
	});

	it('1 works after the Team size tile was just clicked', async () => {
		render(<LadderPage />);
		await userEvent.click(screen.getByRole('button', { name: /^Team size/ }));
		await userEvent.keyboard('1');
		expect(screen.getByRole('button', { name: 'Team size 1v1' })).toBeTruthy();
	});

	it('does nothing while queued', async () => {
		setQueue('2v2');
		render(<LadderPage />);
		await userEvent.keyboard('1');
		expect(screen.getByRole('button', { name: 'Team size 2v2' })).toBeTruthy();
	});

	it('does nothing with Ctrl held', async () => {
		render(<LadderPage />);
		await userEvent.keyboard('{Control>}1{/Control}');
		expect(screen.getByRole('button', { name: 'Team size 2v2' })).toBeTruthy();
	});
});

describe('Space plays and leaves', () => {
	it('plays the chosen size', async () => {
		render(<LadderPage />);
		await userEvent.keyboard('1');
		await userEvent.keyboard(' ');
		expect(mocks.emit).toHaveBeenCalledWith('queue:join', '1v1');
	});

	it('leaves the queue when pressed while waiting', async () => {
		setQueue('2v2');
		render(<LadderPage />);
		await userEvent.keyboard(' ');
		expect(mocks.emit).toHaveBeenCalledWith('queue:leave');
	});

	it('does not leave once a match is found', async () => {
		setQueue('2v2', { matched: { gameId: 'g1', yourTeam: ['Ada'], rivals: ['Bob'] } });
		render(<LadderPage />);
		await userEvent.keyboard(' ');
		expect(mocks.emit).not.toHaveBeenCalledWith('queue:leave');
	});

	it('does not play while typing in a text field', () => {
		render(<LadderPage />);
		const field = document.body.appendChild(document.createElement('input'));
		field.focus();
		fireEvent.keyDown(field, { key: ' ', code: 'Space' });
		expect(mocks.emit).not.toHaveBeenCalled();
	});

	it('shows a Space hint on PLAY', () => {
		vi.useFakeTimers();
		render(<LadderPage />);
		fireEvent.pointerEnter(screen.getByRole('button', { name: 'PLAY' }));
		act(() => {
			vi.advanceTimersByTime(150);
		});
		expect(screen.getByRole('tooltip').textContent).toBe('Space');
		vi.useRealTimers();
	});
});

describe('the hotkey hint on the Team size tile', () => {
	// Hovers the tile and waits past the short delay.
	function hoverTile() {
		vi.useFakeTimers();
		render(<LadderPage />);
		fireEvent.pointerEnter(screen.getByRole('button', { name: /^Team size/ }));
		act(() => {
			vi.advanceTimersByTime(150);
		});
	}

	afterEach(() => vi.useRealTimers());

	it('says "Press 1, 2 or 3" when the tile is hovered', () => {
		hoverTile();
		expect(screen.getByRole('tooltip').textContent).toBe('Press 1, 2 or 3');
	});

	it('is hidden while the tile\'s menu is open', () => {
		hoverTile();
		fireEvent.click(screen.getByRole('button', { name: /^Team size/ }));
		expect(screen.queryByRole('tooltip')).toBeNull();
	});

	it('is not shown while queued, when the keys do nothing', () => {
		setQueue('2v2');
		hoverTile();
		expect(screen.queryByRole('tooltip')).toBeNull();
	});
});
