// Lobbies page: the open public lobbies from LobbyService's GET /lobbies,
// fetched when the page opens and every REFRESH_MS after, until it closes.
'use client';

import { useEffect, useState } from 'react';
import { getToken } from '../login/controller';
import { LOBBY_SERVICE_URL } from './host-lobby';

export interface OpenLobby {
	code: string;
	host: string;
	teamSize: number;
	playerCount: number;
	seats: number;
	// Custom Match tiles: each team's seats (a player with no team yet is in neither).
	teamA: number;
	teamB: number;
}

export const REFRESH_MS = 5000;

// lobbies is null until the first answer; failed is set while the last ask failed.
export function useOpenLobbies(): { lobbies: OpenLobby[] | null; failed: boolean } {
	const [state, setState] = useState<{ lobbies: OpenLobby[] | null; failed: boolean }>({ lobbies: null, failed: false });

	useEffect(() => {
		let open = true;
		const load = async () => {
			try {
				const response = await fetch(`${LOBBY_SERVICE_URL}/lobbies`, { headers: { Authorization: `Bearer ${getToken()}` } });
				if (!response.ok) throw new Error('list-failed');
				const { lobbies } = await response.json() as { lobbies: OpenLobby[] };
				if (open) setState({ lobbies, failed: false });
			} catch {
				if (open) setState((current) => ({ ...current, failed: true }));
			}
		};
		void load();
		const timer = setInterval(() => void load(), REFRESH_MS);
		return () => {
			open = false;
			clearInterval(timer);
		};
	}, []);

	return state;
}
