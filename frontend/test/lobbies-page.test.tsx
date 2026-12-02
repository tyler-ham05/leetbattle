// Lobbies page (/lobby): open lobbies, create a lobby, join by code.
// Pseudocode: test/lobbies-page-test-pseudo.md. Mock-up: the Lobbies artboard
// on https://claude.ai/artifact/Sntshx5pJfv9bJZpFkwtWr.
//
// Nothing here reaches LobbyService: fetch is faked per URL, the router and
// the auth context are fakes.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeUser, jsonResponse, requestsOf, stubFetch } from './helpers';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace: vi.fn() }) }));
vi.mock('../app/login/context', () => ({
	useAuth: () => ({ user: fakeUser, logout: vi.fn(), isLoading: false }),
}));

import LobbiesPage from '../app/lobby/page';
import { LOBBY_SERVICE_URL } from '../app/lobby/host-lobby';

// Four public lobbies, as GET /lobbies lists them: three with a free seat, one full.
const LOBBIES = [
	{ code: 'AB12', host: 'vefvev2', teamSize: 2, playerCount: 3, seats: 4 },
	{ code: 'CD34', host: 'quietloop', teamSize: 3, playerCount: 2, seats: 6 },
	{ code: 'EF56', host: 'nullbyte', teamSize: 1, playerCount: 1, seats: 2 },
	{ code: 'GH78', host: 'stackframe', teamSize: 2, playerCount: 4, seats: 4 },
];

// Fakes LobbyService: GET /lobbies answers `list` (or `listStatus`), POST /lobby answers `host`.
function fakeLobbyService({ list = LOBBIES, listStatus = 200, host = { status: 201, body: { code: 'NEW1' } as unknown } } = {}) {
	return stubFetch((url) => {
		if (url === `${LOBBY_SERVICE_URL}/lobbies`) return jsonResponse({ lobbies: list }, listStatus);
		if (url === `${LOBBY_SERVICE_URL}/lobby`) return jsonResponse(host.body, host.status);
		return jsonResponse({}, 404);
	});
}

const listRequests = (mock: ReturnType<typeof stubFetch>) => requestsOf(mock).filter((request) => request.url === `${LOBBY_SERVICE_URL}/lobbies`);
const hostRequest = (mock: ReturnType<typeof stubFetch>) => requestsOf(mock).find((request) => request.url === `${LOBBY_SERVICE_URL}/lobby`);
// The row for the lobby hosted by `host`, once the list has loaded.
const row = async (host: string) => (await screen.findByText(`${host}'s lobby`)).closest('li') as HTMLElement;
const dialog = () => screen.getByRole('dialog', { name: 'Create lobby' });
const openCreate = () => userEvent.click(screen.getAllByRole('button', { name: 'Create lobby' })[0]);

beforeEach(() => {
	vi.clearAllMocks();
	localStorage.setItem('authToken', 'token-1');
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
	vi.useRealTimers();
	localStorage.clear();
});

describe('the page', () => {
	it('reads "Lobbies" as its heading', () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Lobbies');
	});

	it('explains what the page is for in one line', () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		expect(screen.getByText('Join an open lobby, start your own, or enter a friend\'s code.')).toBeTruthy();
	});
});

describe('open lobbies', () => {
	it('asks LobbyService for GET /lobbies with the player\'s token', async () => {
		const mock = fakeLobbyService();
		render(<LobbiesPage />);
		await row('vefvev2');
		expect(listRequests(mock)[0].headers).toMatchObject({ Authorization: 'Bearer token-1' });
	});

	it('shows each open lobby as a row named after its host', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		expect(await row('vefvev2')).toBeTruthy();
	});

	it('shows a lobby\'s team size', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		expect((await row('vefvev2')).textContent).toContain('2v2');
	});

	it('shows a lobby\'s mode', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		expect((await row('vefvev2')).textContent).toContain('Classic');
	});

	it('shows a lobby\'s players out of its seats', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		expect((await row('vefvev2')).textContent).toContain('3 / 4 players');
	});

	it('shows one seat bar per seat, filled for each player', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		const bars = (await row('quietloop')).querySelectorAll('[data-seat-bar]');
		expect(Array.from(bars, (bar) => bar.getAttribute('data-filled'))).toEqual(['true', 'true', 'false', 'false', 'false', 'false']);
	});

	it('gives a lobby with a free seat a Join button named after it', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		expect(within(await row('vefvev2')).getByRole('button', { name: 'Join vefvev2\'s lobby' }).textContent).toBe('Join');
	});

	it('opens /lobby/<code> when Join is clicked', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		await userEvent.click(within(await row('vefvev2')).getByRole('button', { name: 'Join vefvev2\'s lobby' }));
		expect(push).toHaveBeenCalledWith('/lobby/AB12');
	});

	it('gives a full lobby a disabled "Full" button', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		const button = within(await row('stackframe')).getByRole('button') as HTMLButtonElement;
		expect([button.textContent, button.disabled]).toEqual(['Full', true]);
	});

	it('counts only lobbies with a free seat above the list', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		await row('vefvev2');
		expect(screen.getByText('3 open')).toBeTruthy();
	});

	it('refreshes the list every 5 seconds', async () => {
		vi.useFakeTimers({ shouldAdvanceTime: true });
		const mock = fakeLobbyService();
		render(<LobbiesPage />);
		await row('vefvev2');
		await act(async () => {
			await vi.advanceTimersByTimeAsync(5000);
		});
		expect(listRequests(mock)).toHaveLength(2);
	});

	it('stops refreshing once the page is closed', async () => {
		vi.useFakeTimers({ shouldAdvanceTime: true });
		const mock = fakeLobbyService();
		const { unmount } = render(<LobbiesPage />);
		await row('vefvev2');
		unmount();
		await act(async () => {
			await vi.advanceTimersByTimeAsync(10000);
		});
		expect(listRequests(mock)).toHaveLength(1);
	});
});

describe('no open lobbies', () => {
	it('reads "No open lobbies right now" with no lobbies', async () => {
		fakeLobbyService({ list: [] });
		render(<LobbiesPage />);
		expect(await screen.findByText('No open lobbies right now')).toBeTruthy();
	});

	it('says a new lobby shows up for everyone else', async () => {
		fakeLobbyService({ list: [] });
		render(<LobbiesPage />);
		expect(await screen.findByText('Start one and it shows up here for everyone else.')).toBeTruthy();
	});

	it('puts a Create lobby button in the empty list', async () => {
		fakeLobbyService({ list: [] });
		render(<LobbiesPage />);
		const empty = (await screen.findByText('No open lobbies right now')).parentElement as HTMLElement;
		expect(within(empty).getByRole('button', { name: 'Create lobby' })).toBeTruthy();
	});

	it('says "Couldn\'t load lobbies" as a status when the list fails', async () => {
		fakeLobbyService({ listStatus: 500 });
		render(<LobbiesPage />);
		expect((await screen.findByText('Couldn\'t load lobbies')).closest('[role="status"]')).not.toBeNull();
	});

	it('still offers Create lobby and the code field when the list fails', async () => {
		fakeLobbyService({ listStatus: 500 });
		render(<LobbiesPage />);
		await screen.findByText('Couldn\'t load lobbies');
		expect([screen.queryAllByRole('button', { name: 'Create lobby' }).length > 0, screen.queryByLabelText('Lobby code') !== null]).toEqual([true, true]);
	});
});

describe('create lobby', () => {
	it('has a Create lobby button at the top of the page', () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		// The page's own header (the shared top bar has a header too).
		const header = screen.getByRole('heading', { level: 1 }).closest('header') as HTMLElement;
		expect(within(header).getByRole('button', { name: 'Create lobby' })).toBeTruthy();
	});

	it('opens a "Create lobby" dialog', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		await openCreate();
		expect(dialog()).toBeTruthy();
	});

	it('offers "Anyone" and "Code only"', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		await openCreate();
		expect(within(dialog()).getAllByRole('radio').map((option) => option.textContent)).toEqual(['Anyone', 'Code only']);
	});

	it('picks "Anyone" to begin with', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		await openCreate();
		expect(within(dialog()).getByRole('radio', { name: 'Anyone' }).getAttribute('aria-checked')).toBe('true');
	});

	it('explains "Anyone"', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		await openCreate();
		expect(within(dialog()).getByText('It shows in Open lobbies, and friends can still use the code.')).toBeTruthy();
	});

	it('explains "Code only"', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		await openCreate();
		await userEvent.click(within(dialog()).getByRole('radio', { name: 'Code only' }));
		expect(within(dialog()).getByText('Hidden from Open lobbies. Share the code to invite people.')).toBeTruthy();
	});

	it('hosts a public lobby with "Anyone"', async () => {
		const mock = fakeLobbyService();
		render(<LobbiesPage />);
		await openCreate();
		await userEvent.click(within(dialog()).getByRole('button', { name: 'Create' }));
		expect(hostRequest(mock)?.body).toEqual({ visibility: 'public' });
	});

	it('hosts a code-only lobby with "Code only"', async () => {
		const mock = fakeLobbyService();
		render(<LobbiesPage />);
		await openCreate();
		await userEvent.click(within(dialog()).getByRole('radio', { name: 'Code only' }));
		await userEvent.click(within(dialog()).getByRole('button', { name: 'Create' }));
		expect(hostRequest(mock)?.body).toEqual({ visibility: 'code' });
	});

	it('opens the new lobby once it is created', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		await openCreate();
		await userEvent.click(within(dialog()).getByRole('button', { name: 'Create' }));
		expect(push).toHaveBeenCalledWith('/lobby/NEW1');
	});

	it('says so when the player is already in a lobby', async () => {
		fakeLobbyService({ host: { status: 409, body: { error: 'already-in-lobby' } } });
		render(<LobbiesPage />);
		await openCreate();
		await userEvent.click(within(dialog()).getByRole('button', { name: 'Create' }));
		expect((await within(dialog()).findByRole('alert')).textContent).toBe('You are already in a lobby. Leave it before hosting another.');
	});

	it('says to try again when hosting fails for any other reason', async () => {
		fakeLobbyService({ host: { status: 503, body: { error: 'no-free-code' } } });
		render(<LobbiesPage />);
		await openCreate();
		await userEvent.click(within(dialog()).getByRole('button', { name: 'Create' }));
		expect((await within(dialog()).findByRole('alert')).textContent).toBe('Could not host a lobby. Try again.');
	});

	it('closes the dialog on Cancel without creating a lobby', async () => {
		const mock = fakeLobbyService();
		render(<LobbiesPage />);
		await openCreate();
		await userEvent.click(within(dialog()).getByRole('button', { name: 'Cancel' }));
		expect([screen.queryByRole('dialog'), hostRequest(mock)]).toEqual([null, undefined]);
	});
});

describe('who can join: one box, one sliding highlight', () => {
	const group = () => within(dialog()).getByRole('radiogroup');
	const highlight = () => group().querySelector('[data-seg-highlight]') as HTMLElement;

	it('puts both options in one box with one solid border', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		await openCreate();
		expect([group().className.includes('border'), within(group()).getAllByRole('radio').some((option) => /\bborder\b/.test(option.className))]).toEqual([true, false]);
	});

	it('shows the picked option with one highlight behind it, at the start', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		await openCreate();
		expect(highlight().getAttribute('data-at')).toBe('public');
	});

	it('slides the highlight across to "Code only" when it is picked', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		await openCreate();
		await userEvent.click(within(dialog()).getByRole('radio', { name: 'Code only' }));
		expect(highlight().className).toContain('translate-x-full');
	});

	it('slides smoothly, and not at all with reduced motion', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		await openCreate();
		expect([highlight().className.includes('transition-transform'), highlight().className.includes('motion-reduce:transition-none')]).toEqual([true, true]);
	});
});

describe('look', () => {
	it('keeps corners crisp and borders solid', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		await row('vefvev2');
		// The page itself, not the shared top bar.
		expect(screen.getByRole('main').innerHTML).not.toMatch(/rounded-(xl|2xl|3xl|full)|border-dashed|border-dotted/);
	});

	it('writes numbers in the main font, with only the typed code in mono', async () => {
		fakeLobbyService();
		render(<LobbiesPage />);
		await row('vefvev2');
		expect(Array.from(screen.getByRole('main').querySelectorAll('.font-mono'), (el) => el.getAttribute('id'))).toEqual(['join-lobby-code']);
	});
});
