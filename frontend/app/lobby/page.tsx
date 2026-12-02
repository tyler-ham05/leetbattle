'use client';

import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import RequireAuth from '../login/protected';
import HomeTopBar from '../_home/components/topbar';
import { LOBBY_SERVICE_URL, hostLobby } from '../lobby/host-lobby';
import { useOpenLobbies } from './open-lobbies';
import type { OpenLobby } from './open-lobbies';

// Lobbies page: every open public lobby, a Create lobby button, and the
// US-9-T-2 code field, all on one page, so a player who finds nothing to join
// can start a lobby without going back to the home page.

const BUTTON = 'lb-press inline-flex items-center justify-center font-bold outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed';
const PRIMARY = `${BUTTON} lb-press-lift h-12 rounded-lg bg-primary px-6 text-[15px] text-on-primary hover:brightness-105 disabled:opacity-40`;
const OUTLINE = `${BUTTON} h-11 rounded-lg border border-line px-5 text-[15px] text-ink hover:bg-raised disabled:opacity-40`;
const PANEL = 'rounded-lg border border-line bg-surface';

// US-9-T-2: checks a typed code against LobbyService before sending the
// player anywhere, so a wrong code never opens a socket just to be refused.
function JoinByCode() {
	const router = useRouter();
	const [code, setCode] = useState('');
	const [error, setError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);

	// Only characters a code can have reach the field, and never more than four.
	// Upper-cased here, at the one place the value is set: codes are drawn from
	// an upper-case alphabet and looked up case-sensitively, and the field's
	// `uppercase` class only changes how the value looks, so a code typed in
	// lower case would look right and still miss. LobbyService's alphabet leaves
	// out I, O, 0 and 1 (easy to mix up), so those are dropped as they're typed.
	function handleChange(event: ChangeEvent<HTMLInputElement>) {
		setCode(event.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 4));
	}

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setError(null);
		setSubmitting(true);
		try {
			const response = await fetch(`${LOBBY_SERVICE_URL}/lobby/join/${code}`);
			if (response.ok) {
				router.push(`/lobby/${code}`);
				return;
			}
			setError(response.status === 404 ? 'Lobby not found, please try again' : 'Failed to communicate with server, please try again');
		} catch {
			setError('Failed to communicate with server, please try again');
		} finally {
			setSubmitting(false);
		}
	}

	return (
		<form onSubmit={handleSubmit} className={`${PANEL} flex flex-wrap items-center gap-x-4 gap-y-3 px-6 py-5`}>
			<label htmlFor="join-lobby-code" className="text-[15px] font-semibold">Have a code?</label>
			<input
				id="join-lobby-code"
				aria-label="Lobby code"
				value={code}
				onChange={handleChange}
				maxLength={4}
				placeholder="AB23"
				autoComplete="off"
				className="h-11 w-32 rounded-lg border border-line bg-page px-3 text-center font-mono text-lg font-bold uppercase tracking-[0.2em] outline-none focus:border-primary"
			/>
			<button type="submit" disabled={submitting || code.length !== 4} className={OUTLINE}>Join Lobby</button>
			{error && <div role="alert" className="basis-full text-sm text-danger">{error}</div>}
		</form>
	);
}

// One open lobby: its host, mode, team size, a seat bar and Join (or Full).
function LobbyRow({ lobby, onJoin }: { lobby: OpenLobby; onJoin: () => void }) {
	const full = lobby.playerCount >= lobby.seats;
	return (
		<li className={`${PANEL} grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-7 gap-y-4 px-6 py-5 sm:grid-cols-[minmax(0,1fr)_90px_200px_110px]`}>
			<span className="flex min-w-0 flex-col gap-1">
				<span className="truncate text-[19px] font-bold">{`${lobby.host}'s lobby`}</span>
				<span className="text-[13px] text-muted">Classic</span>
			</span>
			<span className="text-[17px] font-bold max-sm:hidden">{`${lobby.teamSize}v${lobby.teamSize}`}</span>
			<span className="flex flex-col gap-2 max-sm:hidden">
				<span className="text-sm font-semibold">{`${lobby.playerCount} / ${lobby.seats} players`}</span>
				<span aria-hidden="true" className="flex gap-1">
					{Array.from({ length: lobby.seats }, (_, seat) => (
						<span key={seat} data-seat-bar="" data-filled={seat < lobby.playerCount} className={`h-1.5 flex-1 ${seat < lobby.playerCount ? 'bg-primary' : 'bg-line'}`} />
					))}
				</span>
			</span>
			<button
				type="button"
				onClick={onJoin}
				disabled={full}
				aria-label={full ? `${lobby.host}'s lobby is full` : `Join ${lobby.host}'s lobby`}
				className={`${BUTTON} h-11 rounded-lg border text-[15px] ${full ? 'border-line text-muted' : 'border-primary/50 bg-primary/10 text-primary hover:bg-primary hover:text-on-primary'}`}
			>
				{full ? 'Full' : 'Join'}
			</button>
		</li>
	);
}

const VISIBILITY_NOTE = {
	public: 'It shows in Open lobbies, and friends can still use the code.',
	code: 'Hidden from Open lobbies. Share the code to invite people.',
};

// Create lobby: who can join (anyone, from the list, or only with the code), then host.
function CreateDialog({ onClose }: { onClose: () => void }) {
	const router = useRouter();
	const [visibility, setVisibility] = useState<'public' | 'code'>('public');
	const [error, setError] = useState<string | null>(null);
	const [creating, setCreating] = useState(false);

	async function create() {
		setError(null);
		setCreating(true);
		try {
			router.push(`/lobby/${await hostLobby(visibility)}`);
		} catch (failure) {
			setError((failure as Error).message === 'already-in-lobby'
				? 'You are already in a lobby. Leave it before hosting another.'
				: 'Could not host a lobby. Try again.');
			setCreating(false);
		}
	}

	// The options have no border of their own: the box around both has one,
	// so no edge is ever covered, and one highlight slides behind the pick.
	const option = (value: 'public' | 'code', label: string) => (
		<button
			type="button"
			role="radio"
			aria-checked={visibility === value}
			onClick={() => setVisibility(value)}
			className={`${BUTTON} relative h-10 flex-1 rounded-md px-4 text-sm transition-colors duration-200 motion-reduce:transition-none ${visibility === value ? 'text-ink' : 'text-muted hover:text-ink'}`}
		>
			{label}
		</button>
	);

	return (
		<div className="fixed inset-0 z-40 flex items-center justify-center bg-page/75 px-4">
			<div role="dialog" aria-modal="true" aria-labelledby="create-lobby-title" className={`${PANEL} lb-enter flex w-full max-w-md flex-col gap-6 p-7`}>
				<h2 id="create-lobby-title" className="m-0 text-[22px] font-extrabold tracking-[-0.02em]">Create lobby</h2>
				<div className="flex flex-col gap-2.5">
					<span id="who-can-join" className="text-[13px] font-semibold tracking-[0.1em] text-muted">WHO CAN JOIN</span>
					<div role="radiogroup" aria-labelledby="who-can-join" className="relative flex rounded-lg border border-line bg-page p-1">
						<span
							aria-hidden="true"
							data-seg-highlight=""
							data-at={visibility}
							className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-md bg-raised shadow-[inset_0_0_0_1px_var(--lb-muted)] transition-transform duration-200 ease-out motion-reduce:transition-none ${visibility === 'code' ? 'translate-x-full' : 'translate-x-0'}`}
						/>
						{option('public', 'Anyone')}
						{option('code', 'Code only')}
					</div>
					<span className="text-sm text-muted">{VISIBILITY_NOTE[visibility]}</span>
				</div>
				{error && <div role="alert" className="text-sm text-danger">{error}</div>}
				<div className="flex justify-end gap-3">
					<button type="button" onClick={onClose} className={OUTLINE}>Cancel</button>
					<button type="button" onClick={() => void create()} disabled={creating} className={`${PRIMARY} h-11`}>Create</button>
				</div>
			</div>
		</div>
	);
}

function LobbiesContent() {
	const router = useRouter();
	const { lobbies, failed } = useOpenLobbies();
	const [creating, setCreating] = useState(false);
	const openCount = lobbies?.filter((lobby) => lobby.playerCount < lobby.seats).length ?? 0;
	const createButton = <button type="button" onClick={() => setCreating(true)} className={PRIMARY}>Create lobby</button>;

	return (
		<div className="flex min-h-screen flex-col bg-page font-sans text-ink">
			<HomeTopBar />
			<main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-9 px-[clamp(20px,6vw,96px)] pt-14 pb-16">
				<header className="flex flex-wrap items-end justify-between gap-6">
					<div className="flex flex-col gap-2.5">
						<h1 className="m-0 text-[48px] leading-none font-extrabold tracking-[-0.04em]">Lobbies</h1>
						<p className="m-0 text-[15px] text-muted">Join an open lobby, start your own, or enter a friend&apos;s code.</p>
					</div>
					{createButton}
				</header>

				<JoinByCode />

				<section aria-labelledby="open-lobbies-title" className="flex flex-col gap-3.5">
					<div className="flex items-baseline justify-between">
						<h2 id="open-lobbies-title" className="m-0 text-[13px] font-semibold tracking-[0.1em] text-muted">OPEN LOBBIES</h2>
						{!failed && lobbies && lobbies.length > 0 && <span className="text-[13px] text-muted">{`${openCount} open`}</span>}
					</div>
					{failed ? (
						<div role="status" className={`${PANEL} flex flex-col items-center gap-4 px-8 py-12 text-center`}>
							<p className="m-0 text-[20px] font-bold">Couldn&apos;t load lobbies</p>
							<p className="m-0 text-[15px] text-muted">You can still create a lobby or join one by its code.</p>
						</div>
					) : lobbies && lobbies.length === 0 ? (
						<div className={`${PANEL} flex flex-col items-center gap-4 px-8 py-14 text-center`}>
							<p className="m-0 text-[22px] font-bold">No open lobbies right now</p>
							<p className="m-0 text-[15px] text-muted">Start one and it shows up here for everyone else.</p>
							{createButton}
						</div>
					) : lobbies ? (
						<ul className="m-0 flex list-none flex-col gap-2.5 p-0">
							{lobbies.map((lobby) => (
								<LobbyRow key={lobby.code} lobby={lobby} onJoin={() => router.push(`/lobby/${lobby.code}`)} />
							))}
						</ul>
					) : null}
				</section>
			</main>
			{creating && <CreateDialog onClose={() => setCreating(false)} />}
		</div>
	);
}

export default function LobbiesPage() {
	return (
		<RequireAuth>
			<LobbiesContent />
		</RequireAuth>
	);
}
