// US-10 UI fixes: the home screen opens once (pseudocode:
// test/us-10-ui-fixes-test-pseudo.md, "The home screen opens once").
//
// The katana cover and the title and menu rising in play the first time the
// signed-in home screen opens in a page load. Coming back to it from another
// page shows it settled; a new sign-in plays it again.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import { fakeUser } from './helpers';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock('../app/login/context', () => ({
	useAuth: () => ({ user: fakeUser, isLoading: false, logout: () => Promise.resolve() }),
}));

import Home from '../app/page';
import { HOME_INTRO_MS, resetHomeIntro } from '../app/_home/intro';

const title = () => screen.getByRole('heading', { level: 1, name: 'LeetBattle' });
const rows = () => within(screen.getByRole('list', { name: 'Menu' })).getAllByRole('link');
const cover = () => document.querySelector('[data-loader="katana"]');

// Opens the home screen and lets its opening finish, then leaves it.
async function openAndLeave() {
	const { unmount } = render(<Home />);
	await act(async () => {
		await vi.advanceTimersByTimeAsync(HOME_INTRO_MS);
	});
	unmount();
}

beforeEach(() => {
	vi.useFakeTimers();
	// jsdom has no matchMedia.
	vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
	// Every test starts as a fresh page load.
	resetHomeIntro();
});
afterEach(() => {
	cleanup();
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

describe('the first time the home screen opens', () => {
	it('raises the title in', () => {
		render(<Home />);
		expect(title().className).toContain('lb-rise-in');
	});

	it('raises the menu rows in', () => {
		render(<Home />);
		expect(rows().every((row) => row.className.includes('lb-rise-in'))).toBe(true);
	});

	it('covers the screen with the katana opening', () => {
		render(<Home />);
		expect(cover()).not.toBeNull();
	});
});

describe('coming back to the home screen in the same page load', () => {
	it('shows the title settled', async () => {
		await openAndLeave();
		render(<Home />);
		expect(title().className).not.toContain('lb-rise-in');
	});

	it('shows the menu rows settled', async () => {
		await openAndLeave();
		render(<Home />);
		expect(rows().some((row) => row.className.includes('lb-rise-in'))).toBe(false);
	});

	it('plays no katana opening', async () => {
		await openAndLeave();
		render(<Home />);
		expect(cover()).toBeNull();
	});

	// Leaving before the opening ends settles it too once the timer runs, so
	// the same screen kept alive in the background never replays it.
	it('settles the title once the opening has run, without opening it again', async () => {
		render(<Home />);
		await act(async () => {
			await vi.advanceTimersByTimeAsync(HOME_INTRO_MS);
		});
		expect(title().className).not.toContain('lb-rise-in');
	});
});

// UI fixes: leaving Home before the opening ends (Next hides the page and
// cancels its timer) must not make the katana play again on the way back.
describe('leaving the home screen part way through its opening', () => {
	it('plays no katana opening when the player comes back', async () => {
		const { unmount } = render(<Home />);
		await act(async () => {
			await vi.advanceTimersByTimeAsync(HOME_INTRO_MS / 2);
		});
		unmount();
		await act(async () => {
			await vi.advanceTimersByTimeAsync(HOME_INTRO_MS);
		});
		render(<Home />);
		expect(cover()).toBeNull();
	});
});

describe('after a new sign-in', () => {
	it('plays the opening again', async () => {
		await openAndLeave();
		resetHomeIntro();
		render(<Home />);
		expect(title().className).toContain('lb-rise-in');
	});
});
