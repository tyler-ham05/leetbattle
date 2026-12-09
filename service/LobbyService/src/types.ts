export type TeamId = 'a' | 'b';

export interface LobbyPlayer {
	userId: string;
	displayName: string;
	team: TeamId | null;
	connected: boolean;
	ready: boolean;
}

export interface LobbySnapshot {
	players: LobbyPlayer[];
	playerCount: number;
	readyCount: number;
	canReady: boolean;
	readyToStart: boolean;
	teamSize: number;
	hostId: string | null;
}

export interface LobbyReadiness {
	lobbyId: string;
	players: LobbyPlayer[];
}

export interface LobbyStore {
	loadMembers(): Promise<Pick<LobbyPlayer, 'userId' | 'displayName' | 'team'>[]>;
	addMember(_lobbyCode: string, _userId: string, _displayName: string): Promise<void>;
	removeMember(_userId: string): Promise<void>;
	setName(_userId: string, _displayName: string): Promise<void>;
	setTeam(_lobbyCode: string, _userId: string, _team: TeamId): Promise<void>;
	clearTeam(_userId: string): Promise<void>;
}

export interface AuthenticatedUser {
	id: string;
	email: string;
}

// Who can join a hosted lobby. "code" lobbies (the only kind a player can
// currently choose) are reached by code only.
export type LobbyVisibility = 'public' | 'code';

export interface HostLobbyDeps {
	roomOf: (_userId: string) => unknown;
	createRoom: (_visibility: LobbyVisibility) => { code: string; lobby: { addHost: (_userId: string, _displayName: string) => Promise<void> } } | undefined;
}

export interface GetJoinLobbyDeps {
	lobbyExists: (_code: string) => boolean;
}
