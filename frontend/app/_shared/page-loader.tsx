'use client';
import { useLayoutEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { prefersReducedMotion } from './motion';

// How long each loader runs before it removes itself (matches the CSS in globals.css).
export const LOADER_MS = { katana: 2300, clash: 2700, pen: 1300 };

export type LoaderVariant = keyof typeof LOADER_MS;

function Wordmark({ className }: { className: string }) {
	return <span className={className}>Leet<span className="text-primary">Battle</span></span>;
}

// The katana slice: `word` (given the class each copy needs) shows whole,
// a blade streaks along a diagonal cut, then the top and bottom halves glide
// apart as the cover fades. Also played when a team solves a question first
// (game/components/score-feed.tsx), as a pop-up with no cover (`cover={false}`).
export function KatanaScene({ word, cover = true }: { word: (_className: string) => ReactNode; cover?: boolean }) {
	return (
		<>
			{cover && <div className="lb-k-backdrop" />}
			<div className="lb-k-line lb-k-seam" />
			<div className="lb-k-halves">
				<div className="lb-k-part lb-k-part-top"><div className="lb-k-slip lb-k-slip-top"><div className="lb-k-piece lb-k-top">{word('lb-k-word')}</div></div></div>
				<div className="lb-k-part lb-k-part-bottom"><div className="lb-k-slip lb-k-slip-bottom"><div className="lb-k-piece lb-k-bottom">{word('lb-k-word')}</div></div></div>
			</div>
			<div className="lb-k-whole">{word('lb-k-word lb-k-word-in')}</div>
			<div className="lb-k-line lb-k-track"><div className="lb-k-blade" /></div>
		</>
	);
}

// Home: the wordmark is sliced diagonally and the halves glide apart.
function Katana() {
	return <KatanaScene word={(className) => <Wordmark className={className} />} />;
}

// Lobby: the two team panels slam together, VS drops in, then they pull back.
// Only the match's players see it, so the sides are named from their point of
// view: their own team on the left in the primary color.
function Clash() {
	return (
		<>
			<div className="lb-c-backdrop" />
			<div className="lb-c-stage">
				<div className="lb-c-panel lb-c-left">
					<div className="absolute left-[10vw] top-1/2 flex -translate-y-1/2 flex-col gap-3">
						<span className="font-mono text-[15px] font-semibold tracking-[0.2em] text-primary">YOUR TEAM</span>
						<span className="lb-c-word text-primary">Leet</span>
					</div>
				</div>
				<div className="lb-c-panel lb-c-right">
					<div className="absolute right-[10vw] top-1/2 flex -translate-y-1/2 flex-col items-end gap-3">
						<span className="font-mono text-[15px] font-semibold tracking-[0.2em] text-secondary">RIVAL TEAM</span>
						<span className="lb-c-word text-secondary">Battle</span>
					</div>
				</div>
				<span className="lb-c-vs">VS</span>
			</div>
		</>
	);
}

// Sub pages: the wordmark draws in behind the pen tip, then the panel lifts.
function Pen() {
	return (
		<div className="lb-p-cover">
			<div className="relative">
				<Wordmark className="lb-p-word block text-[clamp(80px,13vw,200px)] font-black leading-none tracking-[-0.05em]" />
				<span className="lb-p-tip" />
			</div>
		</div>
	);
}

const SCENES: Record<LoaderVariant, () => React.JSX.Element> = { katana: Katana, clash: Clash, pen: Pen };

export default function PageLoader({ variant }: { variant: LoaderVariant }) {
	const [show, setShow] = useState(true);

	// Plays every time the page opens, refreshes or is shown again, unless the
	// user asked for less motion. Next keeps visited pages alive in the
	// background (React <Activity>), so this runs again each time the page comes
	// back. It is a layout effect so the cover is up before the page paints.
	useLayoutEffect(() => {
		if (prefersReducedMotion()) {
			setShow(false);
			return;
		}
		setShow(true);
		const timer = setTimeout(() => setShow(false), LOADER_MS[variant]);
		return () => clearTimeout(timer);
	}, [variant]);

	if (!show) {
		return null;
	}

	const Scene = SCENES[variant];
	return (
		<div data-loader={variant} aria-hidden="true" className="lb-loader pointer-events-none fixed inset-0 z-50 overflow-hidden text-ink">
			<Scene />
		</div>
	);
}
