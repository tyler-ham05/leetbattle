// Custom Match page (/lobby): the code boxes at the centre, with Create a lobby
// under them. Pseudocode: test/custom-match-page-test-pseudo.md and, for the
// US-10 redesign (no public lobby list, Create writes its code into the
// boxes), test/us-10-ui-fixes-test-pseudo.md.
//
// Nothing here reaches LobbyService: fetch is faked per URL, the router and
// the auth context are fakes. Motion is checked in globals.css.
import * as fs from 'fs';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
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

// Fakes LobbyService: POST /lobby answers `host` and GET /lobby/join/<code>
// answers `join`. Anything else, such as the old GET /lobbies, is a 404.
function fakeLobbyService({ host = { status: 201, body: { code: 'NEW2' } as unknown }, join = 200 } = {}) {
	return stubFetch((url) => {
		if (url === `${LOBBY_SERVICE_URL}/lobby`) return jsonResponse(host.body, host.status);
		if (url.startsWith(`${LOBBY_SERVICE_URL}/lobby/join/`)) return jsonResponse({}, join);
		return jsonResponse({}, 404);
	});
}

const hostRequest = (mock: ReturnType<typeof stubFetch>) => requestsOf(mock).find((request) => request.url === `${LOBBY_SERVICE_URL}/lobby`);
const codeField = () => screen.getByLabelText('Lobby code') as HTMLInputElement;
const boxes = () => screen.getAllByTestId('code-box');
const create = () => screen.getByRole('button', { name: 'Create a lobby' }) as HTMLButtonElement;
const alreadyIn = { status: 409, body: { error: 'already-in-lobby', code: 'K7QM' } };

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
		expect(screen.getByRole('heading', { level: 1 }).parentElement?.querySelector('p')).toBeNull();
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

// US-10: Create a lobby sits under the code boxes, and the new code is
// written into those same boxes before the lobby opens.
describe('no public lobby list', () => {
	it('does not ask LobbyService for a list of lobbies', () => {
		const mock = fakeLobbyService();
		render(<CustomMatchPage />);
		expect(requestsOf(mock).filter((request) => request.url === `${LOBBY_SERVICE_URL}/lobbies`)).toHaveLength(0);
	});

	it('shows no list of lobbies', () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		expect(screen.queryByRole('list')).toBeNull();
	});

	it('asks nothing about who can join', () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		expect(screen.queryByText('Who can join?')).toBeNull();
	});
});

describe('create a lobby', () => {
	it('offers one "Create a lobby" button', () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		expect(screen.getAllByRole('button', { name: 'Create a lobby' })).toHaveLength(1);
	});

	it('hosts the lobby with a POST that sets no visibility', async () => {
		const mock = fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.click(create());
		expect(hostRequest(mock)?.body).toEqual({});
	});

	it('reads "Creating…" and is disabled while the lobby is being made', async () => {
		// The host request never answers, so the page stays waiting.
		stubFetch(() => new Promise<Response>(() => undefined));
		render(<CustomMatchPage />);
		await userEvent.click(create());
		const waiting = screen.getByRole('button', { name: 'Creating…' }) as HTMLButtonElement;
		expect(waiting.disabled).toBe(true);
	});

	it('writes the new code into the four boxes', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.click(create());
		await waitFor(() => expect(boxes().map((box) => box.textContent)).toEqual(['N', 'E', 'W', '2']));
	});

	it('labels the boxes "Your code" once the lobby is made', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.click(create());
		expect(await screen.findByText('Your code')).toBeTruthy();
	});

	it('says "Opening your lobby…" once the lobby is made', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.click(create());
		expect(await screen.findByText('Opening your lobby…')).toBeTruthy();
	});

	it('then opens /lobby/<code>', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.click(create());
		await waitFor(() => expect(push).toHaveBeenCalledWith('/lobby/NEW2'), { timeout: 2000 });
	});

	it('hides the Create a lobby button once a full code is typed, so only Join is offered', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		await userEvent.type(codeField(), 'K7QM');
		expect(screen.queryByRole('button', { name: 'Create a lobby' })).toBeNull();
	});

	it('says to try again when the lobby cannot be made', async () => {
		fakeLobbyService({ host: { status: 503, body: { error: 'no-free-code' } } });
		render(<CustomMatchPage />);
		await userEvent.click(create());
		expect((await screen.findByRole('alert')).textContent).toBe('Could not host a lobby. Try again.');
	});

	it('brings the Create a lobby button back, enabled, when the lobby cannot be made', async () => {
		fakeLobbyService({ host: { status: 503, body: { error: 'no-free-code' } } });
		render(<CustomMatchPage />);
		await userEvent.click(create());
		await screen.findByRole('alert');
		expect(create().disabled).toBe(false);
	});
});

// LobbyService refuses a second lobby and names the one the player is in; the
// page offers to take them back, or to leave it and make a fresh one.
describe('already in a lobby', () => {
	it('names the lobby the player is in', async () => {
		fakeLobbyService({ host: alreadyIn });
		render(<CustomMatchPage />);
		await userEvent.click(create());
		expect(await screen.findByText('You are already in lobby K7QM')).toBeTruthy();
	});

	it('takes the player back to it with "Rejoin <code>"', async () => {
		fakeLobbyService({ host: alreadyIn });
		render(<CustomMatchPage />);
		await userEvent.click(create());
		await userEvent.click(await screen.findByRole('button', { name: 'Rejoin K7QM' }));
		expect(push).toHaveBeenCalledWith('/lobby/K7QM');
	});

	it('asks LobbyService to replace the old lobby with "Leave and create new"', async () => {
		const mock = fakeLobbyService({ host: alreadyIn });
		render(<CustomMatchPage />);
		await userEvent.click(create());
		await userEvent.click(await screen.findByRole('button', { name: 'Leave and create new' }));
		expect(requestsOf(mock).filter((request) => request.url === `${LOBBY_SERVICE_URL}/lobby`)[1].body).toEqual({ replace: true });
	});

	// The second request is the replacing one; the fake answers 409 to both, so
	// it is switched to a success first.
	it('opens the new lobby once "Leave and create new" answers with a code', async () => {
		let attempts = 0;
		stubFetch(() => {
			attempts += 1;
			return attempts === 1 ? jsonResponse(alreadyIn.body, 409) : jsonResponse({ code: 'FRSH' }, 201);
		});
		render(<CustomMatchPage />);
		await userEvent.click(create());
		await userEvent.click(await screen.findByRole('button', { name: 'Leave and create new' }));
		await waitFor(() => expect(push).toHaveBeenCalledWith('/lobby/FRSH'), { timeout: 2000 });
	});
});

describe('motion and look', () => {
	it('turns off the pen wipe and the rising boxes with reduced motion', () => {
		const reduced = css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)'));
		expect(['.lb-cm-word', '.lb-cm-box'].map((selector) => reduced.includes(selector))).toEqual([true, true]);
	});

	it('keeps corners crisp and borders solid', async () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		expect(screen.getByRole('main').innerHTML).not.toMatch(/rounded-(xl|2xl|3xl|full)|border-dashed|border-dotted/);
	});

	it('uses mono only for the code boxes', () => {
		fakeLobbyService();
		render(<CustomMatchPage />);
		const mono = Array.from(screen.getByRole('main').querySelectorAll('.font-mono'));
		expect(mono.every((el) => el.hasAttribute('data-code-boxes'))).toBe(true);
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

	it('plays once: opening the page again shows it settled', () => {
		fakeLobbyService();
		markCustomMatchIntro();
		const { unmount } = render(<CustomMatchPage />);
		unmount();
		render(<CustomMatchPage />);
		expect(heading().querySelector('.lb-cm-word')).toBeNull();
	});
});
