'use client';
import { useLayoutEffect, useState } from 'react';

// The home screen's opening (the katana cover, the title and menu rising in)
// plays when the player first arrives after signing in or reloading, not when
// they come back to it from another page: that is a plain, settled screen.
// The flag lives for the page load, so a reload or a new sign-in plays it again.
export const HOME_INTRO_MS = 2600;
let played = false;

// Forget that the opening played, so the next sign-in shows it again.
export function resetHomeIntro() {
	played = false;
}

// True while the opening should show. Next keeps visited pages alive in the
// background, so this also settles the screen before it paints when it is
// shown again.
export function useHomeIntro(): boolean {
	const [intro, setIntro] = useState(!played);
	useLayoutEffect(() => {
		if (played) {
			setIntro(false);
			return;
		}
		const timer = setTimeout(() => {
			played = true;
			setIntro(false);
		}, HOME_INTRO_MS);
		return () => clearTimeout(timer);
	}, []);
	return intro;
}
