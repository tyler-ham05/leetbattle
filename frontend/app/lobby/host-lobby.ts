// US-9-T-1: hosting a lobby. LobbyService draws the code and reads who the
// host is from the login token. Lobbies are reached by their code.
import { getToken } from '../login/controller';

export const LOBBY_SERVICE_URL = process.env.NEXT_PUBLIC_LOBBY_URL ?? 'http://localhost:4003';

// Thrown when the player is already in a lobby: `code` is that lobby, so the
// page can offer to rejoin it.
export class AlreadyInLobbyError extends Error {
	readonly code?: string;

	constructor(code?: string) {
		super('already-in-lobby');
		this.code = code;
	}
}

// Resolves with the new lobby's code; rejects when LobbyService refuses.
// `replace` leaves the lobby the player is in first.
export async function hostLobby(replace = false): Promise<string> {
	const response = await fetch(`${LOBBY_SERVICE_URL}/lobby`, {
		method: 'POST',
		headers: { Authorization: `Bearer ${getToken()}`, 'Content-Type': 'application/json' },
		body: JSON.stringify(replace ? { replace: true } : {}),
	});
	const body = await response.json() as { code: string; error?: string };
	// The error's message is LobbyService's refusal code, e.g. already-in-lobby.
	if (response.status === 409 && body.error === 'already-in-lobby') throw new AlreadyInLobbyError(body.code);
	if (!response.ok) throw new Error(body.error ?? 'host-failed');
	return body.code;
}
