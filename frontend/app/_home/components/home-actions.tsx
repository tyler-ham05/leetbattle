'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import CodeRain from './code-rain';
import { CUSTOM_MATCH, markCustomMatchIntro } from '../../lobby/intro';

// Home menu: the ways to play, then the player's profile. The Ladder is the
// main way, so it is "Play" and comes first; lobbies (the Lobbies page) are
// "Custom Match". Hosting is Create lobby on that page, and Settings and Log
// out are in the account menu.
export const MENU = [
	{ title: 'Play', description: 'Queue for a 1v1, 2v2 or 3v3 match', href: '/ladder' },
	{ title: 'Custom Match', description: 'Start a lobby or join one with a code', href: '/lobby' },
	{ title: 'Practice', description: 'Three random problems in the editor', href: '/editor' },
	// The player's own profile (also in the account menu).
	{ title: 'Profile', description: 'Your rank, record and recent matches', href: '/profile' },
	{ title: 'Settings', description: 'Your name, password and colours', href: '/settings' },
];

// Signed-in home screen, styled like a game title screen: the player's name,
// a big LeetBattle title and a stacked menu, over the falling code.
// Hover, Tab or the arrow keys pick a row; Enter opens it.
export default function HomeActions({ intro = false }: { intro?: boolean }) {
	const router = useRouter();
	const [selected, setSelected] = useState(0);
	const selectedRef = useRef(0);
	const rows = useRef<(HTMLElement | null)[]>([]);

	const select = (index: number) => {
		selectedRef.current = index;
		setSelected(index);
	};

	useEffect(() => {
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
				e.preventDefault();
				const next = (selectedRef.current + (e.key === 'ArrowDown' ? 1 : -1) + MENU.length) % MENU.length;
				selectedRef.current = next;
				setSelected(next);
				rows.current[next]?.focus();
			}
			// A focused row opens itself; with nothing focused, Enter opens the selected row.
			const nothingFocused = !document.activeElement || document.activeElement === document.body;
			if (e.key === 'Enter' && nothingFocused) {
				if (MENU[selectedRef.current].href === CUSTOM_MATCH) markCustomMatchIntro();
				router.push(MENU[selectedRef.current].href);
			}
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	});

	return (
		<div className="relative flex w-full flex-1 self-stretch overflow-hidden">
			<CodeRain />
			<div aria-hidden="true" className="lb-title-fade pointer-events-none absolute inset-0" />
			<div className="relative flex flex-1 flex-col justify-center px-[clamp(24px,8vw,110px)] py-16">
				<h1 className={`${intro ? 'lb-rise-in' : ''} m-0 text-[clamp(56px,8vw,96px)] font-black leading-[0.9] tracking-[-0.055em]`} style={{ '--d': '0.1s' } as CSSProperties}>
					Leet<span className="text-primary">Battle</span>
				</h1>
				<ul aria-label="Menu" className="mt-14 mb-0 flex list-none flex-col gap-0.5 p-0">
					{MENU.map((option, i) => (
						<li key={option.title}>
							<Link
								ref={(el) => {
									rows.current[i] = el;
								}}
								href={option.href}
								// Custom Match plays its opening only when it's opened from here.
								onClick={option.href === CUSTOM_MATCH ? markCustomMatchIntro : undefined}
								data-selected={i === selected}
								onMouseEnter={() => select(i)}
								onFocus={() => select(i)}
								className={`lb-title-row ${intro ? 'lb-rise-in' : ''}`}
								style={{ '--d': `${0.25 + i * 0.07}s` } as CSSProperties}
							>
								<span>{option.title}</span>
								<span className="lb-title-desc">{option.description}</span>
							</Link>
						</li>
					))}
				</ul>
			</div>
			<div className="absolute bottom-11 left-[clamp(24px,8vw,110px)] hidden items-center gap-5 text-[13px] text-muted sm:flex">
				<span className="flex items-center gap-2"><kbd className="lb-key">↑</kbd><kbd className="lb-key">↓</kbd><span>Select</span></span>
				<span className="flex items-center gap-2"><kbd className="lb-key">Enter</kbd><span>Open</span></span>
			</div>
		</div>
	);
}
