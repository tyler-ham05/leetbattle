'use client';

import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import RequireAuth from '../login/protected';
import HomeTopBar from '../_home/components/topbar';
import Tooltip from '../_shared/tooltip';
import { AlreadyInLobbyError, LOBBY_SERVICE_URL, hostLobby } from '../lobby/host-lobby';
import { takeCustomMatchIntro } from './intro';

// Custom Match (/lobby): the code boxes are the centre of the page. Type a
// code to join a lobby, or Create a lobby: its new code is written into the
// same boxes before the lobby opens.

const BUTTON = 'lb-press inline-flex items-center justify-center font-extrabold outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed';
const PRIMARY = `${BUTTON} h-14 rounded-md bg-primary px-11 text-lg text-on-primary hover:brightness-105 disabled:opacity-55`;
const OUTLINE = `${BUTTON} h-14 rounded-md border border-line px-8 text-[17px] text-ink hover:bg-raised disabled:opacity-55`;

// The Create hint (Space) shows this quickly, like the editor's Run and Submit hints.
const CREATE_TIP_MS = 100;

// How long the new code shows in the boxes before the lobby opens.
const SHOW_CODE_MS = 900;

// US-9-T-2: the code is checked against LobbyService before the player is
// sent anywhere. Only characters a code can have are taken (no I, O, 0 or
// 1), upper-cased as they're typed.
function CustomMatchContent() {
	const router = useRouter();
	// The opening plays only when the home menu opened the page (read once).
	const [intro] = useState(takeCustomMatchIntro);
	const [code, setCode] = useState('');
	const [focused, setFocused] = useState(false);
	const [joinError, setJoinError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);
	// Create lobby: the code LobbyService made, and what went wrong if it didn't.
	const [made, setMade] = useState<string | null>(null);
	const [creating, setCreating] = useState(false);
	const [createError, setCreateError] = useState<string | null>(null);
	// The lobby the player is still in, when LobbyService says so.
	const [inLobby, setInLobby] = useState<string | null>(null);

	// Next keeps this page alive (hidden) while a lobby is open; coming back
	// starts clean, so Create always makes a new lobby.
	useEffect(() => {
		setCode('');
		setJoinError(null);
		setSubmitting(false);
		setMade(null);
		setCreating(false);
		setCreateError(null);
		setInLobby(null);
	}, []);

	useEffect(() => {
		if (!made) return;
		const open = setTimeout(() => router.push(`/lobby/${made}`), SHOW_CODE_MS);
		return () => clearTimeout(open);
	}, [made, router]);

	const shown = made ?? code;
	const complete = !made && code.length === 4;

	function handleChange(event: ChangeEvent<HTMLInputElement>) {
		setCode(event.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 4));
	}

	async function handleJoin(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setJoinError(null);
		setSubmitting(true);
		try {
			const response = await fetch(`${LOBBY_SERVICE_URL}/lobby/join/${code}`);
			if (response.ok) {
				router.push(`/lobby/${code}`);
				return;
			}
			setJoinError(response.status === 404 ? 'Lobby not found, please try again' : 'Failed to communicate with server, please try again');
		} catch {
			setJoinError('Failed to communicate with server, please try again');
		} finally {
			setSubmitting(false);
		}
	}

	async function create(replace = false) {
		setCreateError(null);
		setCreating(true);
		try {
			setMade(await hostLobby(replace));
		} catch (failure) {
			if (failure instanceof AlreadyInLobbyError && failure.code) setInLobby(failure.code);
			else setCreateError('Could not host a lobby. Try again.');
			setCreating(false);
		}
	}

	// Space creates a lobby, whenever the Create button is on the page. It is left
	// alone while typing a code (a code never has a space), with Ctrl, Cmd or Alt
	// held, and once a lobby is being made. Read through a ref so the listener is
	// added once and always sees the latest state.
	const canCreate = !made && !complete && !inLobby && !creating;
	const hotkey = useRef<(_event: KeyboardEvent) => void>(() => undefined);
	hotkey.current = (event) => {
		if (event.key !== ' ' && event.code !== 'Space') return;
		if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
		if ((event.target as HTMLElement | null)?.closest('input, textarea, select, [contenteditable="true"]')) return;
		if (!canCreate) return;
		// Space would also press whatever button is focused, so take it over.
		event.preventDefault();
		(document.activeElement as HTMLElement | null)?.blur?.();
		void create();
	};
	useEffect(() => {
		const listener = (event: KeyboardEvent) => hotkey.current(event);
		window.addEventListener('keydown', listener);
		return () => window.removeEventListener('keydown', listener);
	}, []);

	return (
		<div className="flex min-h-screen flex-col bg-page font-sans text-ink">
			<HomeTopBar />
			<main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-14 px-[clamp(20px,6vw,96px)] pt-[clamp(28px,7vh,76px)] pb-24 text-center">
				<h1 className="relative m-0 inline-block text-[clamp(52px,7vw,88px)] leading-[0.95] font-black tracking-[-0.055em]">
					<span className={`${intro ? 'lb-cm-word' : ''} inline-block`}>Custom Match</span>
					{intro && <span aria-hidden="true" className="lb-cm-tip" />}
				</h1>

				<form onSubmit={handleJoin} className="flex flex-col items-center gap-6">
					<label htmlFor="join-lobby-code" className={`text-[13px] font-bold tracking-[0.12em] uppercase ${made ? 'text-primary' : 'text-muted'}`}>
						{made ? 'Your code' : 'Have a code?'}
					</label>
					<div data-code-boxes="" className="relative flex gap-3 font-mono sm:gap-[18px] [perspective:600px]">
						{[0, 1, 2, 3].map((index) => (
							<span
								key={index}
								data-testid="code-box"
								className={`${intro ? 'lb-cm-box' : ''} relative flex h-[clamp(88px,12vw,132px)] w-[clamp(68px,9vw,104px)] items-center justify-center rounded-md border bg-surface text-[clamp(44px,6vw,64px)] font-extrabold ${made || complete ? 'lb-cm-lit border-primary' : focused && index === code.length ? 'border-muted bg-raised' : 'border-line'}`}
								style={{ animationDelay: `${made || complete ? index * 0.08 : 0.55 + index * 0.07}s` }}
							>
								{shown[index] && <span className="lb-cm-ch">{shown[index]}</span>}
								{!made && focused && index === code.length && <span data-pen-bar="" aria-hidden="true" className="lb-cm-bar" />}
							</span>
						))}
						<input
							id="join-lobby-code"
							aria-label="Lobby code"
							value={shown}
							onChange={handleChange}
							onFocus={() => setFocused(true)}
							onBlur={() => setFocused(false)}
							disabled={Boolean(made)}
							maxLength={4}
							autoComplete="off"
							className="absolute inset-0 cursor-text opacity-0"
						/>
					</div>
					<div className="flex min-h-14 flex-col items-center justify-center gap-2">
						{complete && (
							<button type="submit" disabled={submitting} className={`${PRIMARY} lb-cm-go`}>
								{`Join ${code}`}
							</button>
						)}
						{made && <span className="text-[15px] text-muted">Opening your lobby…</span>}
						{joinError && <div role="alert" className="text-sm text-danger">{joinError}</div>}
					</div>
				</form>

				{!made && !complete && (inLobby ? (
					<div className="flex w-full max-w-[640px] flex-col items-center gap-7 rounded-lg border border-line bg-surface px-10 py-9">
						<div className="flex flex-col gap-2">
							<span className="text-[26px] font-black tracking-[-0.03em]">{`You are already in lobby ${inLobby}`}</span>
							<span className="text-base text-muted">Go back to it, or leave it and start a fresh one.</span>
						</div>
						<div className="flex flex-wrap justify-center gap-3.5">
							<button type="button" onClick={() => router.push(`/lobby/${inLobby}`)} className={PRIMARY}>{`Rejoin ${inLobby}`}</button>
							<button type="button" onClick={() => void create(true)} disabled={creating} className={OUTLINE}>Leave and create new</button>
						</div>
					</div>
				) : (
					<div className="flex w-full max-w-[560px] flex-col items-center gap-6">
						<div aria-hidden="true" className="flex w-full items-center gap-6">
							<span className="h-px flex-1 bg-line" />
							<span className="text-sm text-muted">or</span>
							<span className="h-px flex-1 bg-line" />
						</div>
						{createError && <div role="alert" className="text-base text-danger">{createError}</div>}
						<Tooltip label="Space" delay={CREATE_TIP_MS}>
							<button type="button" onClick={() => void create()} disabled={creating} className={PRIMARY}>
								{creating ? 'Creating…' : 'Create a lobby'}
							</button>
						</Tooltip>
					</div>
				))}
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
