// Custom Match page (/lobby): the approved Arena design, built for real.
// Pseudocode: test/custom-match-page-test-pseudo.md. Design: the Arena
// artboard on https://claude.ai/artifact/S4MDRAszGf9krEJd1n5dm7.
//
// Nothing here reaches LobbyService: fetch is faked per URL, the router and
// the auth context are fakes. Motion is checked in globals.css.
import * as fs from 'fs';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeUser, jsonResponse, requestsOf, stubFetch } from './helpers';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace: vi.fn() }) }));
vi.mock('../app/login/context', () => ({
	useAuth: () => ({ user: fakeUser, logout: vi.fn(), isLoading: false }),
}));

import CustomMatchPage from '../app/lobby/page';
import { markCustomMatchIntro } from '../app/lobby/intro';
import { LOBBY_SERVICE_URL } from '../app/lobby/host-lobby';

const css = fs.readFileSync(path.resolve(__dirname, '../app/globals.css'), 'utf8');

// Four public lobbies, as GET /lobbies lists them: three with a free seat, one full.
// cyan has a player who hasn't picked a team (3 players, 2 on teams).
const LOBBIES = [
	{ code: 'AB34', host: 'vefvev2', teamSize: 2, playerCount: 3, seats: 4, teamA: 2, teamB: 0 },
	{ code: 'CD56', host: 'quietloop', teamSize: 3, playerCount: 2, seats: 6, teamA: 1, teamB: 1 },
	{ code: 'EF78', host: 'nullbyte', teamSize: 1, playerCount: 1, seats: 2, teamA: 1, teamB: 0 },
	{ code: 'GH92', host: 'stackframe', teamSize: 2, playerCount: 4, seats: 4, teamA: 2, teamB: 2 },
];

// Fakes LobbyService: GET /lobbies answers `list`, POST /lobby answers `host`,
// GET /lobby/join/<code> answers `join`.
function fakeLobbyService({ list = LOBBIES, listStatus = 200, host = { status: 201, body: { code: 'NEW2' } as unknown }, join = 200 } = {}) {
	return stubFetch((url) => {
		if (url === `${LOBBY_SERVICE_URL}/lobbies`) return jsonResponse({ lobbies: list }, listStatus);
		if (url === `${LOBBY_SERVICE_URL}/lobby`) return jsonResponse(host.body, host.status);
		if (url.startsWith(`${LOBBY_SERVICE_URL}/lobby/join/`)) return jsonResponse({}, join);
		return jsonResponse({}, 404);
	});
}

const listRequests = (mock: ReturnType<typeof stubFetch>) => requestsOf(mock).filter((request) => request.url === `${LOBBY_SERVICE_URL}/lobbies`);
const hostRequest = (mock: ReturnType<typeof stubFetch>) => requestsOf(mock).find((request) => request.url === `${LOBBY_SERVICE_URL}/lobby`);
const codeField = () => screen.getByLabelText('Lobby code') as HTMLInputElement;
const boxes = () => screen.getAllByTestId('code-box');
const tiles = () => screen.getAllByRole('listitem');
// The tile for the lobby hosted by `host`, once the list has loaded.
const tile = async (host: string) => (await screen.findByText(host)).closest('li') as HTMLElement;
const flip = () => document.querySelector('.lb-cm-flip') as HTMLElement;
const front = () => screen.getByRole('button', { name: 'Create lobby' });
const back = () => document.querySelector('[data-face="back"]') as HTMLElement;
const turn = async () => userEvent.click(front());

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

describe('heading', () => {
	it('reads "Custom Match"', () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Custom Match');
	});

	// The opening plays when the home menu opened the page (see "the opening" below).
	it('draws in with the pen wipe', () => {
		fakeLobbyService();
		markCustomMatchIntro();
		render(<CustomMatchPage />);
		const heading = screen.getByRole('heading', { level: 1 });
		expect([heading.querySelector('.lb-cm-word') !== null, heading.querySelector('.lb-cm-tip') !== null]).toEqual([true, true]);
	});

	it('blinks the pen bar three times, then fades it away', () => {
		expect(css).toMatch(/\.lb-cm-tip::after \{[^}]*animation: lb-caret 1\.06s linear 3/);
	});

	it('has no line of text under the heading', () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		const header = screen.getByRole('heading', { level: 1 }).closest('header') as HTMLElement;
		expect(header.querySelector('p')).toBeNull();
	});
});

describe('join by code: four big boxes', () => {
	it('labels the code "Have a code?" and names it "Lobby code"', () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		expect([screen.getByText('Have a code?').tagName, codeField().id]).toEqual(['LABEL', 'join-lobby-code']);
	});

	it('shows the code as four boxes', () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		expect(boxes()).toHaveLength(4);
	});

	it('puts a typed character in its own box', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.type(codeField(), 'K7');
		expect(boxes().map((box) => box.textContent)).toEqual(['K', '7', '', '']);
	});

	it('upper-cases lower-case letters', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.type(codeField(), 'kq');
		expect(codeField().value).toBe('KQ');
	});

	it('drops I, O, 0 and 1', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.type(codeField(), 'AI0O1B');
		expect(codeField().value).toBe('AB');
	});

	it('shows the blinking pen bar in the next box while the field has focus', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.type(codeField(), 'K7');
		expect(boxes().map((box) => box.querySelector('[data-pen-bar]') !== null)).toEqual([false, false, true, false]);
	});

	it('takes no more than four characters', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.type(codeField(), 'K7QMZ');
		expect(codeField().value).toBe('K7QM');
	});

	it('shows "Join <code>" once all four are in', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.type(codeField(), 'K7QM');
		expect(screen.getByRole('button', { name: 'Join K7QM' })).toBeTruthy();
	});

	it('shows no Join button with fewer than four', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.type(codeField(), 'K7Q');
		expect(screen.queryByRole('button', { name: /^Join K7Q/ })).toBeNull();
	});

	it('checks the code and opens /lobby/<code> on a 200', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.type(codeField(), 'K7QM');
		await userEvent.click(screen.getByRole('button', { name: 'Join K7QM' }));
		await waitFor(() => expect(push).toHaveBeenCalledWith('/lobby/K7QM'));
	});

	it('says "Lobby not found, please try again" on a 404', async () => {
		fakeLobbyService({ join: 404 });
		render(<CustomMatchPage />);
		await userEvent.type(codeField(), 'K7QM');
		await userEvent.click(screen.getByRole('button', { name: 'Join K7QM' }));
		expect((await screen.findByRole('alert')).textContent).toBe('Lobby not found, please try again');
	});

	it('says "Failed to communicate with server, please try again" on any other failure', async () => {
		fakeLobbyService({ join: 500 });
		render(<CustomMatchPage />);
		await userEvent.type(codeField(), 'K7QM');
		await userEvent.click(screen.getByRole('button', { name: 'Join K7QM' }));
		expect((await screen.findByRole('alert')).textContent).toBe('Failed to communicate with server, please try again');
	});
});

describe('lobby tiles', () => {
	it('puts Create lobby first', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await tile('vefvev2');
		expect(within(tiles()[0]).getByRole('button', { name: 'Create lobby' })).toBeTruthy();
	});

	it('gives each open lobby a tile with its host\'s name', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		expect((await tile('quietloop')).textContent).toContain('quietloop');
	});

	it('reads "<n>v<n> Classic"', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		expect((await tile('quietloop')).textContent).toContain('3v3 Classic');
	});

	it('reads "<players> / <seats> players"', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		expect((await tile('quietloop')).textContent).toContain('2 / 6 players');
	});

	it('fills a Team 1 bar per Team 1 player, in the primary colour', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		const cells = Array.from((await tile('vefvev2')).querySelectorAll('[data-team="a"] [data-cell]'));
		expect(cells.map((cell) => cell.getAttribute('data-filled') === 'true' && cell.className.includes('bg-primary'))).toEqual([true, true]);
	});

	it('fills a Team 2 bar per Team 2 player, in the secondary colour', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		const cells = Array.from((await tile('quietloop')).querySelectorAll('[data-team="b"] [data-cell]'));
		expect(cells.map((cell) => cell.getAttribute('data-filled') === 'true' && cell.className.includes('bg-secondary'))).toEqual([true, false, false]);
	});

	it('counts a player with no team in "players" but lights no bar for them', async () => {
		// vefvev2: 3 players, 2 on Team 1, none on Team 2.
		fakeLobbyService();
		render(<CustomMatchPage />);
		expect((await tile('vefvev2')).querySelectorAll('[data-cell][data-filled="true"]')).toHaveLength(2);
	});

	it('names each team\'s bars for screen readers', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		expect(within(await tile('quietloop')).getAllByRole('img').map((bars) => bars.getAttribute('aria-label'))).toEqual(['Team 1: 1 of 3', 'Team 2: 1 of 3']);
	});

	it('opens /lobby/<code> from a tile\'s Join', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.click(within(await tile('vefvev2')).getByRole('button', { name: 'Join vefvev2\'s lobby' }));
		expect(push).toHaveBeenCalledWith('/lobby/AB34');
	});

	it('gives a full tile a disabled "Full" button', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		const button = within(await tile('stackframe')).getByRole('button') as HTMLButtonElement;
		expect([button.textContent, button.disabled]).toEqual(['Full', true]);
	});

	it('fades a full tile', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		expect((await tile('stackframe')).className).toContain('lb-cm-full');
	});

	it('puts the team size behind each tile as giant text hidden from screen readers', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		const giant = (await tile('quietloop')).querySelector('.lb-cm-giant') as HTMLElement;
		expect([giant.textContent, giant.getAttribute('aria-hidden')]).toEqual(['3v3', 'true']);
	});

	it('sizes the giant text from the tile\'s width and centres it', () => {
		expect(css).toMatch(/\.lb-cm-giant \{[^}]*font-size: 56cqw;[^}]*justify-content: center;/);
	});

	it('nudges the giant digits like the Ladder (0.04em for 1v1)', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		const digits = (await tile('nullbyte')).querySelectorAll<HTMLElement>('.lb-cm-giant > span');
		expect(digits[0].style.getPropertyValue('--lb-nudge')).toBe('0.04em');
	});

	it('refreshes the list every 5 seconds', async () => {
		vi.useFakeTimers({ shouldAdvanceTime: true });
		const mock = fakeLobbyService();
		render(<CustomMatchPage />);
		await tile('vefvev2');
		await act(async () => {
			await vi.advanceTimersByTimeAsync(5000);
		});
		expect(listRequests(mock)).toHaveLength(2);
	});

	it('stops refreshing once the page closes', async () => {
		vi.useFakeTimers({ shouldAdvanceTime: true });
		const mock = fakeLobbyService();
		const { unmount } = render(<CustomMatchPage />);
		await tile('vefvev2');
		unmount();
		await act(async () => {
			await vi.advanceTimersByTimeAsync(10000);
		});
		expect(listRequests(mock)).toHaveLength(1);
	});

	it('keeps a tile it already shows on refresh, so it never replays its entrance', async () => {
		vi.useFakeTimers({ shouldAdvanceTime: true });
		fakeLobbyService();
		render(<CustomMatchPage />);
		const before = await tile('vefvev2');
		await act(async () => {
			await vi.advanceTimersByTimeAsync(5000);
		});
		expect(await tile('vefvev2')).toBe(before);
	});
});

describe('no open lobbies / list failed', () => {
	it('says "Nobody is hosting right now." beside Create lobby', async () => {
		fakeLobbyService({ list: [] });
		render(<CustomMatchPage />);
		expect(await screen.findByText('Nobody is hosting right now.')).toBeTruthy();
	});

	it('says "Your lobby will be the first tile here."', async () => {
		fakeLobbyService({ list: [] });
		render(<CustomMatchPage />);
		expect(await screen.findByText('Your lobby will be the first tile here.')).toBeTruthy();
	});

	it('says "Couldn\'t load lobbies" as a status when the list fails', async () => {
		fakeLobbyService({ listStatus: 500 });
		render(<CustomMatchPage />);
		expect((await screen.findByText('Couldn\'t load lobbies')).closest('[role="status"]')).not.toBeNull();
	});

	it('still offers Create lobby and the code boxes when the list fails', async () => {
		fakeLobbyService({ listStatus: 500 });
		render(<CustomMatchPage />);
		await screen.findByText('Couldn\'t load lobbies');
		expect([screen.queryByRole('button', { name: 'Create lobby' }) !== null, screen.queryByLabelText('Lobby code') !== null]).toEqual([true, true]);
	});
});

describe('create lobby: the card flip', () => {
	it('flips the tile over', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await turn();
		expect(flip().getAttribute('data-turned')).toBe('true');
	});

	it('turns the card 180 degrees', () => {
		expect(css).toMatch(/\.lb-cm-flip\[data-turned="true"\] \.lb-cm-card \{ transform: rotateY\(180deg\); \}/);
	});

	it('asks "Who can join?" with "Anyone" and "Code only" on the back', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await turn();
		expect([within(back()).getByText('Who can join?') !== null, within(back()).getAllByRole('radio').map((option) => option.textContent)]).toEqual([true, ['Anyone', 'Code only']]);
	});

	it('picks "Anyone" to begin with', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await turn();
		expect(within(back()).getByRole('radio', { name: 'Anyone' }).getAttribute('aria-checked')).toBe('true');
	});

	it('puts the options in one box with one border and one sliding highlight', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await turn();
		const group = within(back()).getByRole('radiogroup');
		expect([group.className.includes('border'), group.querySelectorAll('[data-seg-highlight]').length]).toEqual([true, 1]);
	});

	it('explains "Anyone"', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await turn();
		expect(within(back()).getByText('Shows here as a tile for everyone.')).toBeTruthy();
	});

	it('explains "Code only"', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await turn();
		await userEvent.click(within(back()).getByRole('radio', { name: 'Code only' }));
		expect(within(back()).getByText('Only people with the code.')).toBeTruthy();
	});

	it('flips back on Back without creating a lobby', async () => {
		const mock = fakeLobbyService();
		render(<CustomMatchPage />);
		await turn();
		await userEvent.click(within(back()).getByRole('button', { name: 'Back' }));
		expect([flip().getAttribute('data-turned'), hostRequest(mock)]).toEqual(['false', undefined]);
	});

	it('hides the front from screen readers and the keyboard while flipped', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await turn();
		const frontFace = flip().querySelector('[data-face="front"]') as HTMLElement;
		expect([frontFace.hasAttribute('inert'), back().hasAttribute('inert')]).toEqual([true, false]);
	});

	it('hides the back from screen readers and the keyboard while not flipped', () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		expect(back().hasAttribute('inert')).toBe(true);
	});

	it('hosts a public lobby with "Anyone"', async () => {
		const mock = fakeLobbyService();
		render(<CustomMatchPage />);
		await turn();
		await userEvent.click(within(back()).getByRole('button', { name: 'Create' }));
		expect(hostRequest(mock)?.body).toEqual({ visibility: 'public' });
	});

	it('hosts a code-only lobby with "Code only"', async () => {
		const mock = fakeLobbyService();
		render(<CustomMatchPage />);
		await turn();
		await userEvent.click(within(back()).getByRole('radio', { name: 'Code only' }));
		await userEvent.click(within(back()).getByRole('button', { name: 'Create' }));
		expect(hostRequest(mock)?.body).toEqual({ visibility: 'code' });
	});

	it('writes the new code onto the back with the pen wipe', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await turn();
		await userEvent.click(within(back()).getByRole('button', { name: 'Create' }));
		expect((await within(back()).findByText('NEW2')).className).toContain('lb-cm-word');
	});

	it('then opens /lobby/<code>', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await turn();
		await userEvent.click(within(back()).getByRole('button', { name: 'Create' }));
		await waitFor(() => expect(push).toHaveBeenCalledWith('/lobby/NEW2'), { timeout: 2000 });
	});

	it('says so on the back when the player is already in a lobby', async () => {
		fakeLobbyService({ host: { status: 409, body: { error: 'already-in-lobby' } } });
		render(<CustomMatchPage />);
		await turn();
		await userEvent.click(within(back()).getByRole('button', { name: 'Create' }));
		expect((await within(back()).findByRole('alert')).textContent).toBe('You are already in a lobby. Leave it before hosting another.');
	});

	it('says to try again on any other failure', async () => {
		fakeLobbyService({ host: { status: 503, body: { error: 'no-free-code' } } });
		render(<CustomMatchPage />);
		await turn();
		await userEvent.click(within(back()).getByRole('button', { name: 'Create' }));
		expect((await within(back()).findByRole('alert')).textContent).toBe('Could not host a lobby. Try again.');
	});
});

describe('motion and look', () => {
	it('turns off the flip, the pen wipe, the rising tiles and the sheen with reduced motion', () => {
		const reduced = css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)'));
		expect(['.lb-cm-card', '.lb-cm-word', '.lb-cm-rise', '.lb-cm-tile::before'].map((selector) => reduced.includes(selector))).toEqual([true, true, true, true]);
	});

	it('keeps corners crisp and borders solid', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await tile('vefvev2');
		expect(screen.getByRole('main').innerHTML).not.toMatch(/rounded-(xl|2xl|3xl|full)|border-dashed|border-dotted/);
	});

	it('uses mono only for the code boxes and the giant team size', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await tile('vefvev2');
		const mono = Array.from(screen.getByRole('main').querySelectorAll('.font-mono, .lb-cm-giant'));
		expect(mono.every((el) => el.hasAttribute('data-code-boxes') || el.classList.contains('lb-cm-giant'))).toBe(true);
	});
});

// The opening plays only when the player clicks into Custom Match from the
// home menu (pseudocode: "The opening plays only when the player clicks into
// Custom Match"). The home menu's side is in home-menu-names.test.tsx.
describe('the opening', () => {
	const heading = () => screen.getByRole('heading', { level: 1 });

	it('draws the heading in when the home menu opened the page', () => {
		fakeLobbyService();
		markCustomMatchIntro();
		render(<CustomMatchPage />);
		expect(heading().querySelector('.lb-cm-word')).not.toBeNull();
	});

	it('shows the heading settled when opened any other way', () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		expect([heading().querySelector('.lb-cm-word'), heading().querySelector('.lb-cm-tip')]).toEqual([null, null]);
	});

	it('does not raise the code boxes in when opened any other way', () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		expect(boxes().some((box) => box.className.includes('lb-cm-box'))).toBe(false);
	});

	it('does not raise the first tiles in when opened any other way', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		expect((await tile('vefvev2')).className).not.toContain('lb-cm-rise');
	});

	it('still raises in a lobby that turns up on a later refresh', async () => {
		vi.useFakeTimers({ shouldAdvanceTime: true });
		const mock = fakeLobbyService();
		render(<CustomMatchPage />);
		await tile('vefvev2');
		mock.mockImplementation(async (url: string | URL | Request) => (String(url) === `${LOBBY_SERVICE_URL}/lobbies`
			? jsonResponse({ lobbies: [...LOBBIES, { code: 'JK23', host: 'latecomer', teamSize: 1, playerCount: 1, seats: 2, teamA: 1, teamB: 0 }] })
			: jsonResponse({}, 404)));
		await act(async () => {
			await vi.advanceTimersByTimeAsync(5000);
		});
		expect((await tile('latecomer')).className).toContain('lb-cm-rise');
	});

	it('plays once: opening the page again shows it settled', () => {
		fakeLobbyService();
		markCustomMatchIntro();
		const { unmount } = render(<CustomMatchPage />);
		unmount();
		render(<CustomMatchPage />);
		expect(heading().querySelector('.lb-cm-word')).toBeNull();
	});
});
