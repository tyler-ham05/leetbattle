// Custom Match (/lobby): Space creates a lobby, and the Create button says so on hover.
// Pseudocode: test/lobby-hotkey-test-pseudo.md. Nothing here reaches LobbyService.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeUser, jsonResponse, requestsOf, stubFetch } from './helpers';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock('../app/login/context', () => ({
	useAuth: () => ({ user: fakeUser, logout: vi.fn(), isLoading: false }),
}));

import CustomMatchPage from '../app/lobby/page';
import { LOBBY_SERVICE_URL } from '../app/lobby/host-lobby';

function fakeLobbyService(host = { status: 201, body: { code: 'NEW2' } as unknown }) {
	return stubFetch((url) => (url === `${LOBBY_SERVICE_URL}/lobby` ? jsonResponse(host.body, host.status) : jsonResponse({}, 404)));
}
const hosted = (mock: ReturnType<typeof stubFetch>) => requestsOf(mock).filter((request) => request.url === `${LOBBY_SERVICE_URL}/lobby`);

beforeEach(() => {
	vi.clearAllMocks();
	localStorage.setItem('authToken', 'token-1');
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
	vi.useRealTimers();
	localStorage.clear();
	sessionStorage.clear();
});

describe('Space creates a lobby', () => {
	it('asks LobbyService to host a lobby', async () => {
		const mock = fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.keyboard(' ');
		expect(hosted(mock).length).toBe(1);
	});

	it('writes the new code into the boxes', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.keyboard(' ');
		expect((await screen.findAllByTestId('code-box')).map((box) => box.textContent).join('')).toBe('NEW2');
	});

	it('works right after the Create button was clicked into focus elsewhere on the page', async () => {
		const mock = fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.click(screen.getByRole('heading', { level: 1 }));
		await userEvent.keyboard(' ');
		expect(hosted(mock).length).toBe(1);
	});

	it('does not create twice when Space is pressed again', async () => {
		const mock = fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.keyboard('  ');
		expect(hosted(mock).length).toBe(1);
	});

	it('does nothing while typing in the code field', async () => {
		const mock = fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.type(screen.getByLabelText('Lobby code'), ' ');
		expect(hosted(mock).length).toBe(0);
	});

	it('does nothing with Ctrl held', async () => {
		const mock = fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.keyboard('{Control>} {/Control}');
		expect(hosted(mock).length).toBe(0);
	});

	it('does nothing once a full code is typed, when Create is hidden', async () => {
		const mock = fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.type(screen.getByLabelText('Lobby code'), 'ABCD');
		await userEvent.keyboard(' ');
		expect(hosted(mock).length).toBe(0);
	});

	it('does nothing on the already-in-lobby prompt', async () => {
		const mock = fakeLobbyService({ status: 409, body: { error: 'already-in-lobby', code: 'K7QM' } });
		render(<CustomMatchPage />);
		await userEvent.click(screen.getByRole('button', { name: 'Create a lobby' }));
		await screen.findByText(/already in lobby K7QM/);
		await userEvent.keyboard(' ');
		expect(hosted(mock).length).toBe(1);
	});
});

describe('the Create button hint', () => {
	it('says "Space" when hovered', () => {
		fakeLobbyService();
		vi.useFakeTimers();
		render(<CustomMatchPage />);
		fireEvent.pointerEnter(screen.getByRole('button', { name: 'Create a lobby' }));
		act(() => {
			vi.advanceTimersByTime(150);
		});
		expect(screen.getByRole('tooltip').textContent).toBe('Space');
	});
});
