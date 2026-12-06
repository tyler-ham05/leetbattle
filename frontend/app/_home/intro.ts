'use client';
import { useLayoutEffect, useState } from 'react';

// The home screen's opening (the katana cover, the title and menu rising in)
// plays when the player first arrives after signing in or reloading, not when
// they come back to it from another page: that is a plain, settled screen.
// The flag lives for the page load, so a reload or a new sign-in plays it again.
export const HOME_INTRO_MS = 2600;
// When the opening started, so leaving Home part way through (which cancels its
// timer) can't make it play again from the start on the way back.
let startedAt: number | null = null;

// Forget that the opening played, so the next sign-in shows it again.
export function resetHomeIntro() {
	startedAt = null;
}

const left = () => (startedAt === null ? HOME_INTRO_MS : HOME_INTRO_MS - (Date.now() - startedAt));

// True while the opening should show. Next keeps visited pages alive in the
// background, so this also settles the screen before it paints when it is
// shown again.
export function useHomeIntro(): boolean {
	const [intro, setIntro] = useState(() => left() > 0);
	useLayoutEffect(() => {
		if (startedAt === null) startedAt = Date.now();
		const remaining = left();
		if (remaining <= 0) {
			setIntro(false);
			return;
		}
		const timer = setTimeout(() => setIntro(false), remaining);
		return () => clearTimeout(timer);
	}, []);
	return intro;
}
