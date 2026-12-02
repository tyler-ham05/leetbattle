// US-9-2: Join a lobby by code (pseudocode: test/join.test.pseudo.md)
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeUser, jsonResponse, requestsOf, stubFetch } from './helpers';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace: vi.fn() }) }));
// Lobbies page: the open-lobbies list is faked as empty, so these tests only see the join request.
vi.mock('../app/lobby/open-lobbies', () => ({ useOpenLobbies: () => ({ lobbies: [], failed: false }) }));
vi.mock('../app/login/context', () => ({
	useAuth: () => ({ user: fakeUser, logout: vi.fn(), isLoading: false }),
}));

import JoinPage from '../app/lobby/page';
import { LOBBY_SERVICE_URL } from '../app/lobby/host-lobby';

beforeEach(() => {
	vi.clearAllMocks();
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

const codeField = () => screen.getByLabelText('Lobby code') as HTMLInputElement;
const joinButton = () => screen.getByRole('button', { name: 'Join Lobby' });

describe('US-9-2 typing a lobby code', () => {
	// A lobby code is always four characters, so a fifth never lands in the field.
	it('US-9-2 keeps only the first four characters typed into the lobby code field', async () => {
		render(<JoinPage />);
		await userEvent.type(codeField(), 'ABCDEF');
		expect(codeField().value).toBe('ABCD');
	});

	// Anything that is not a letter or a digit never reaches the field's value.
	it('US-9-2 drops a non-alphanumeric character typed into the lobby code field', async () => {
		render(<JoinPage />);
		// Lobbies page: '3' instead of '1', since a 1 is never in a code and is now dropped too.
		await userEvent.type(codeField(), 'A3!2');
		expect(codeField().value).toBe('A32');
	});

	// Codes are drawn from an upper-case alphabet (LobbyService's
	// LOBBY_CODE_ALPHABET) and looked up in a case-sensitive Map, so a code
	// typed in lower case has to become upper case to match. The field's
	// `uppercase` class only transforms how the value looks, not the value.
	it('US-9-2 upper-cases a lower-case lobby code typed into the field', async () => {
		render(<JoinPage />);
		await userEvent.type(codeField(), 'abcd');
		expect(codeField().value).toBe('ABCD');
	});

	// LobbyService's alphabet leaves out I, O, 0 and 1, so a code never has them.
	it('drops I, O, 0 and 1, in either case, as they are typed', async () => {
		render(<JoinPage />);
		await userEvent.type(codeField(), 'AI0O1Bio');
		expect(codeField().value).toBe('AB');
	});

	it('shows an example code a lobby could really have', () => {
		render(<JoinPage />);
		expect(codeField().placeholder).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/);
	});
});

describe('US-9-2 submitting a lobby code', () => {
	// The typed code becomes the endpoint's path parameter.
	it('US-9-2 calls GET /lobby/join/<code> with the typed code when Join Lobby is submitted', async () => {
		const fetchMock = stubFetch(() => jsonResponse({}, 200));
		render(<JoinPage />);
		await userEvent.type(codeField(), 'ABCD');
		await userEvent.click(joinButton());
		await waitFor(() => expect(requestsOf(fetchMock)[0]).toMatchObject({
			url: `${LOBBY_SERVICE_URL}/lobby/join/ABCD`,
			method: 'GET',
		}));
	});

	// A 200 means the lobby exists, so the player is sent straight to it.
	it('US-9-2 navigates to /lobby/<code> when the join request answers 200', async () => {
		stubFetch(() => jsonResponse({}, 200));
		render(<JoinPage />);
		await userEvent.type(codeField(), 'ABCD');
		await userEvent.click(joinButton());
		await waitFor(() => expect(push).toHaveBeenCalledWith('/lobby/ABCD'));
	});

	// A 404 means no lobby has that code; the player is told in red text, not sent anywhere.
	it('US-9-2 shows "Lobby not found, please try again" when the join request answers 404', async () => {
		stubFetch(() => jsonResponse({}, 404));
		render(<JoinPage />);
		await userEvent.type(codeField(), 'ABCD');
		await userEvent.click(joinButton());
		expect((await screen.findByRole('alert')).textContent).toBe('Lobby not found, please try again');
	});

	// Any other failure (a 500, or the request never reaching the server) gets the generic message.
	it('US-9-2 shows "Failed to communicate with server, please try again" when the join request fails for any other reason', async () => {
		stubFetch(() => jsonResponse({}, 500));
		render(<JoinPage />);
		await userEvent.type(codeField(), 'ABCD');
		await userEvent.click(joinButton());
		expect((await screen.findByRole('alert')).textContent).toBe('Failed to communicate with server, please try again');
	});
});
