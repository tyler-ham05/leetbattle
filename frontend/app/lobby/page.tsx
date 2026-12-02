'use client';

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ChangeEvent, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import RequireAuth from '../login/protected';
import HomeTopBar from '../_home/components/topbar';
import { LOBBY_SERVICE_URL, hostLobby } from '../lobby/host-lobby';
import { useOpenLobbies } from './open-lobbies';
import type { OpenLobby } from './open-lobbies';
import { takeCustomMatchIntro } from './intro';

// Custom Match (/lobby): the Arena design. Every open public lobby is a tile,
// the first tile is Create lobby (it flips over to who can join), and a code
// is typed into four big boxes, all on one page, so a player who finds
// nothing to join can start a lobby right there.

const BUTTON = 'lb-press inline-flex items-center justify-center font-extrabold outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed';
const PRIMARY = `${BUTTON} h-10 rounded-md bg-primary px-5 text-[15px] text-on-primary hover:brightness-105 disabled:opacity-40`;
const OUTLINE = `${BUTTON} h-10 rounded-md border border-line px-5 text-[15px] text-ink hover:bg-raised`;
const TILE = 'relative overflow-hidden rounded-lg border';

// The Ladder's optical nudge for the giant digits (the 1's flag needs the most).
const NUDGE: Record<number, string | undefined> = { 1: '0.04em', 2: '0.01em' };
// How long the new code shows on the card before the lobby opens.
const SHOW_CODE_MS = 900;

// US-9-T-2: the code is checked against LobbyService before the player is
// sent anywhere. Custom Match: typed into four big boxes; only characters a
// code can have are taken (no I, O, 0 or 1), upper-cased as they're typed.
function CodeBoxes({ intro }: { intro: boolean }) {
	const router = useRouter();
	const [code, setCode] = useState('');
	const [focused, setFocused] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);
	const complete = code.length === 4;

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
		<form onSubmit={handleSubmit} className="flex flex-col gap-3">
			<label htmlFor="join-lobby-code" className="text-[13px] font-bold tracking-[0.12em] text-muted uppercase">Have a code?</label>
			<div className="flex gap-3.5">
				<div data-code-boxes="" className="relative flex gap-3 font-mono [perspective:600px]">
					{[0, 1, 2, 3].map((index) => (
						<span
							key={index}
							data-testid="code-box"
							className={`${intro ? 'lb-cm-box' : ''} relative flex h-[98px] w-20 items-center justify-center rounded-lg border bg-surface text-[50px] font-extrabold ${complete ? 'lb-cm-lit border-primary' : focused && index === code.length ? 'border-muted bg-raised' : 'border-line'}`}
							style={{ animationDelay: `${complete ? index * 0.08 : 0.55 + index * 0.07}s` }}
						>
							{code[index] && <span className="lb-cm-ch">{code[index]}</span>}
							{focused && index === code.length && <span data-pen-bar="" aria-hidden="true" className="lb-cm-bar" />}
						</span>
					))}
					<input
						id="join-lobby-code"
						aria-label="Lobby code"
						value={code}
						onChange={handleChange}
						onFocus={() => setFocused(true)}
						onBlur={() => setFocused(false)}
						maxLength={4}
						autoComplete="off"
						className="absolute inset-0 cursor-text opacity-0"
					/>
				</div>
				{complete && (
					<button type="submit" disabled={submitting} className={`${BUTTON} lb-cm-go h-[98px] rounded-lg bg-primary px-6 text-[17px] text-on-primary hover:brightness-105`}>
						{`Join ${code}`}
					</button>
				)}
			</div>
			{error && <div role="alert" className="text-sm text-danger">{error}</div>}
		</form>
	);
}

// One team's seats as bars: filled for each player on it, in its colour.
function TeamBars({ label, seats, filled, colour, team }: { label: string; seats: number; filled: number; colour: string; team: 'a' | 'b' }) {
	return (
		<span role="img" aria-label={`${label}: ${filled} of ${seats}`} data-team={team} className="flex flex-1 gap-1">
			{Array.from({ length: seats }, (_, seat) => (
				<span key={seat} data-cell="" data-filled={seat < filled} className={`h-2.5 flex-1 transition-colors duration-500 ${seat < filled ? colour : 'bg-line'}`} style={{ transitionDelay: `${seat * 0.06}s` }} />
			))}
		</span>
	);
}

// One open lobby: host, size, Join or Full, the players and each team's bars,
// with the team size behind it.
function LobbyTile({ lobby, delay, rise, onJoin }: { lobby: OpenLobby; delay: string; rise: boolean; onJoin: () => void }) {
	const full = lobby.playerCount >= lobby.seats;
	const nudge = NUDGE[lobby.teamSize] ? ({ '--lb-nudge': NUDGE[lobby.teamSize] } as CSSProperties) : undefined;
	return (
		<li className={`lb-cm-tile ${rise ? 'lb-cm-rise' : ''} ${TILE} flex flex-col border-line bg-surface px-6 py-6 hover:border-primary/45 ${full ? 'lb-cm-full' : ''}`} style={{ animationDelay: delay }}>
			<span aria-hidden="true" className="lb-cm-giant font-mono">
				<span style={nudge}>{lobby.teamSize}</span>
				<span>v</span>
				<span style={nudge}>{lobby.teamSize}</span>
			</span>
			<div className="relative flex items-start justify-between gap-3">
				<div className="flex min-w-0 flex-col gap-1.5">
					<span className="truncate text-2xl font-black tracking-[-0.03em]">{lobby.host}</span>
					<span className="text-[13px] text-muted">{`${lobby.teamSize}v${lobby.teamSize} Classic`}</span>
				</div>
				<button
					type="button"
					onClick={onJoin}
					disabled={full}
					aria-label={full ? `${lobby.host}'s lobby is full` : `Join ${lobby.host}'s lobby`}
					className={`${BUTTON} h-[38px] shrink-0 rounded-md border px-4 text-sm ${full ? 'border-line text-muted' : 'border-primary/50 bg-primary/10 text-primary hover:bg-primary hover:text-on-primary'}`}
				>
					{full ? 'Full' : 'Join'}
				</button>
			</div>
			<div className="relative mt-auto flex flex-col gap-2.5">
				<span className="text-sm font-bold">{`${lobby.playerCount} / ${lobby.seats} players`}</span>
				<span className="flex gap-3.5">
					<TeamBars label="Team 1" seats={lobby.teamSize} filled={lobby.teamA} colour="bg-primary" team="a" />
					<TeamBars label="Team 2" seats={lobby.teamSize} filled={lobby.teamB} colour="bg-secondary" team="b" />
				</span>
			</div>
		</li>
	);
}

const VISIBILITY_NOTE = {
	public: 'Shows here as a tile for everyone.',
	code: 'Only people with the code.',
};

// Create lobby: the first tile. It flips over to who can join; Create hosts
// the lobby, writes its code onto the card with the pen wipe, then opens it.
function CreateTile({ intro }: { intro: boolean }) {
	const router = useRouter();
	const [turned, setTurned] = useState(false);
	const [visibility, setVisibility] = useState<'public' | 'code'>('public');
	const [error, setError] = useState<string | null>(null);
	const [creating, setCreating] = useState(false);
	const [made, setMade] = useState<string | null>(null);

	useEffect(() => {
		if (!made) return;
		const open = setTimeout(() => router.push(`/lobby/${made}`), SHOW_CODE_MS);
		return () => clearTimeout(open);
	}, [made, router]);

	async function create() {
		setError(null);
		setCreating(true);
		try {
			setMade(await hostLobby(visibility));
		} catch (failure) {
			setError((failure as Error).message === 'already-in-lobby'
				? 'You are already in a lobby. Leave it before hosting another.'
				: 'Could not host a lobby. Try again.');
			setCreating(false);
		}
	}

	const option = (value: 'public' | 'code', label: string) => (
		<button
			type="button"
			role="radio"
			aria-checked={visibility === value}
			onClick={() => setVisibility(value)}
			className={`${BUTTON} relative h-[38px] flex-1 rounded-md px-3 text-sm font-bold transition-colors duration-200 motion-reduce:transition-none ${visibility === value ? 'text-ink' : 'text-muted hover:text-ink'}`}
		>
			{label}
		</button>
	);

	return (
		<li className={`lb-cm-flip ${intro ? 'lb-cm-rise' : ''}`} data-turned={turned} style={{ animationDelay: '0.35s' }}>
			<div className="lb-cm-card">
				<div data-face="front" inert={turned} className="lb-cm-face">
					<button
						type="button"
						aria-label="Create lobby"
						onClick={() => setTurned(true)}
						className={`lb-cm-tile ${TILE} flex h-full w-full flex-col border-primary/45 bg-primary/[0.07] px-6 py-6 text-left text-ink hover:bg-primary/[0.11] focus-visible:outline-2 focus-visible:outline-primary`}
					>
						<span className="relative text-[13px] font-bold tracking-[0.12em] text-primary">YOUR OWN</span>
						<span className="relative mt-auto text-[34px] leading-none font-black tracking-[-0.04em]">Create lobby</span>
						<span className="relative mt-2.5 text-sm text-muted">Pick who can join, then share the code.</span>
					</button>
				</div>
				<div data-face="back" inert={!turned} className={`lb-cm-face lb-cm-back ${TILE} flex flex-col gap-3 border-primary/45 bg-surface px-5 py-5`}>
					{made ? (
						<>
							<span className="text-[13px] font-bold tracking-[0.12em] text-muted">YOUR CODE</span>
							<span className="relative mt-auto inline-block self-start font-mono text-[58px] leading-none font-extrabold tracking-[0.08em]">
								<span className="lb-cm-word inline-block">{made}</span>
								<span aria-hidden="true" className="lb-cm-tip" />
							</span>
							<span className="text-sm text-muted">Opening your lobby…</span>
						</>
					) : (
						<>
							<span className="text-xl leading-none font-black tracking-[-0.03em]">Who can join?</span>
							<div role="radiogroup" aria-label="Who can join" className="relative flex rounded-lg border border-line bg-page p-1">
								<span
									aria-hidden="true"
									data-seg-highlight=""
									className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-md bg-raised shadow-[inset_0_0_0_1px_var(--lb-muted)] transition-transform duration-300 ease-out motion-reduce:transition-none ${visibility === 'code' ? 'translate-x-full' : 'translate-x-0'}`}
								/>
								{option('public', 'Anyone')}
								{option('code', 'Code only')}
							</div>
							<span className="text-[13px] text-muted">{VISIBILITY_NOTE[visibility]}</span>
							{error && <div role="alert" className="text-[13px] text-danger">{error}</div>}
							<div className="mt-auto flex gap-2.5">
								<button type="button" onClick={() => setTurned(false)} className={`${OUTLINE} flex-1`}>Back</button>
								<button type="button" onClick={() => void create()} disabled={creating} className={`${PRIMARY} flex-[1.5]`}>Create</button>
							</div>
						</>
					)}
				</div>
			</div>
		</li>
	);
}

function CustomMatchContent() {
	const router = useRouter();
	const { lobbies, failed } = useOpenLobbies();
	// The opening plays only when the home menu opened the page (read once).
	const [intro] = useState(takeCustomMatchIntro);
	// The lobbies in the first answer rise in one after another; any that
	// arrive later rise in on their own.
	const firstBatch = useRef<Set<string> | null>(null);
	if (lobbies && !firstBatch.current) firstBatch.current = new Set(lobbies.map((lobby) => lobby.code));

	return (
		<div className="flex min-h-screen flex-col bg-page font-sans text-ink">
			<HomeTopBar />
			<main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-11 px-[clamp(20px,6vw,96px)] pt-[clamp(28px,7vh,76px)] pb-16">
				<header className="flex flex-wrap items-end justify-between gap-10">
					<h1 className="relative m-0 inline-block text-[clamp(48px,6vw,76px)] leading-[0.95] font-black tracking-[-0.055em]">
						<span className={`${intro ? 'lb-cm-word' : ''} inline-block`}>Custom Match</span>
						{intro && <span aria-hidden="true" className="lb-cm-tip" />}
					</h1>
					<CodeBoxes intro={intro} />
				</header>

				<ul aria-label="Lobbies" className="m-0 grid list-none auto-rows-[212px] gap-5 p-0 sm:grid-cols-2 lg:grid-cols-3">
					<CreateTile intro={intro} />
					{failed ? (
						<li role="status" className="flex flex-col justify-center gap-3 px-7 sm:col-span-1 lg:col-span-2">
							<span className="text-[28px] font-black tracking-[-0.04em]">Couldn&apos;t load lobbies</span>
							<span className="text-base text-muted">You can still create a lobby or join one by its code.</span>
						</li>
					) : lobbies && lobbies.length === 0 ? (
						<li className={`${intro ? 'lb-cm-rise' : ''} flex flex-col justify-center gap-3 px-7 sm:col-span-1 lg:col-span-2`} style={{ animationDelay: '0.5s' }}>
							<span className="text-[30px] font-black tracking-[-0.04em]">Nobody is hosting right now.</span>
							<span className="text-base text-muted">Your lobby will be the first tile here.</span>
						</li>
					) : (
						lobbies?.map((lobby, index) => (
							<LobbyTile
								key={lobby.code}
								lobby={lobby}
								delay={firstBatch.current?.has(lobby.code) ? `${0.45 + index * 0.09}s` : '0s'}
								// A lobby that turns up later always rises in; the first ones only with the opening.
								rise={intro || !firstBatch.current?.has(lobby.code)}
								onJoin={() => router.push(`/lobby/${lobby.code}`)}
							/>
						))
					)}
				</ul>
			</main>
		</div>
	);
}

export default function CustomMatchPage() {
	return (
		<RequireAuth>
			<CustomMatchContent />
		</RequireAuth>
	);
}
