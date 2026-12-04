// Home menu: three ways to play (Play, Custom Match, Practice), then Profile and
// Settings. Log out lives in the account menu. Pseudocode:
// test/home-menu-names-test-pseudo.md and test/us-10-ui-fixes-test-pseudo.md.
// Pure rendering: the router and the auth context are fakes.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeUser } from './helpers';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, replace: vi.fn() }) }));
vi.mock('../app/login/context', () => ({
	useAuth: () => ({ user: fakeUser, logout: vi.fn(), isLoading: false }),
}));

import HomeActions from '../app/_home/components/home-actions';
import HomeTopBar from '../app/_home/components/topbar';

const ROWS = ['Play', 'Custom Match', 'Practice', 'Profile', 'Settings'];
const menu = () => screen.getByRole('list', { name: 'Menu' });
const rowText = () => within(menu()).getAllByRole('listitem').map((row) => row.textContent ?? '');
// Each row's title: the longest row name its text starts with ("Custom Match" before "Play").
const titles = () => rowText().map((text) => [...ROWS].sort((a, b) => b.length - a.length).find((name) => text.startsWith(name)) ?? text);
const link = (title: string) => within(menu()).getByRole('link', { name: new RegExp(`^${title}`) });
const selected = () => menu().querySelector('[data-selected="true"]')?.textContent ?? '';

beforeEach(() => {
	vi.clearAllMocks();
	// jsdom has no matchMedia.
	vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

describe('home menu: three ways to play', () => {
	it('reads Play, Custom Match, Practice, Profile, Settings, in that order', () => {
		render(<HomeActions />);
		expect(titles()).toEqual(ROWS);
	});

	it('opens /ladder from Play', () => {
		render(<HomeActions />);
		expect(link('Play').getAttribute('href')).toBe('/ladder');
	});

	it('opens /lobby from Custom Match', () => {
		render(<HomeActions />);
		expect(link('Custom Match').getAttribute('href')).toBe('/lobby');
	});

	it('opens /editor from Practice', () => {
		render(<HomeActions />);
		expect(link('Practice').getAttribute('href')).toBe('/editor');
	});

	it('opens /profile from Profile', () => {
		render(<HomeActions />);
		expect(link('Profile').getAttribute('href')).toBe('/profile');
	});

	it('describes Profile', () => {
		render(<HomeActions />);
		expect(link('Profile').textContent).toBe('ProfileYour rank, record and recent matches');
	});

	it('describes Custom Match as starting a lobby or joining one with a code', () => {
		render(<HomeActions />);
		expect(link('Custom Match').textContent).toBe('Custom MatchStart a lobby or join one with a code');
	});

	it('keeps Play\'s description', () => {
		render(<HomeActions />);
		expect(link('Play').textContent).toBe('PlayQueue for a 1v1, 2v2 or 3v3 match');
	});

	it('keeps Practice\'s description', () => {
		render(<HomeActions />);
		expect(link('Practice').textContent).toBe('PracticeThree random problems in the editor');
	});

	it('has no Host Lobby', () => {
		render(<HomeActions />);
		expect(rowText().some((text) => text.startsWith('Host Lobby'))).toBe(false);
	});

	it('opens /settings from Settings', () => {
		render(<HomeActions />);
		expect(link('Settings').getAttribute('href')).toBe('/settings');
	});

	it('has no Log out', () => {
		render(<HomeActions />);
		expect(rowText().some((text) => text.startsWith('Log out'))).toBe(false);
	});

	it('still offers Settings in the account menu', async () => {
		render(<HomeTopBar />);
		await userEvent.click(screen.getByRole('button', { name: 'Account menu' }));
		expect(screen.getByRole('link', { name: 'Settings' }).getAttribute('href')).toBe('/settings');
	});

	it('still offers Log out in the account menu', async () => {
		render(<HomeTopBar />);
		await userEvent.click(screen.getByRole('button', { name: 'Account menu' }));
		expect(screen.getByRole('button', { name: 'Log out' })).toBeTruthy();
	});

	it('selects Play when the page opens', () => {
		render(<HomeActions />);
		expect(selected()).toMatch(/^Play/);
	});

	it('moves to Custom Match on arrow down from Play', async () => {
		render(<HomeActions />);
		await userEvent.keyboard('{ArrowDown}');
		expect(selected()).toMatch(/^Custom Match/);
	});

	it('reaches Practice on two arrow downs from Play', async () => {
		render(<HomeActions />);
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		expect(selected()).toMatch(/^Practice/);
	});

	it('reaches Profile on three arrow downs from Play', async () => {
		render(<HomeActions />);
		await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
		expect(selected()).toMatch(/^Profile/);
	});

	it('reaches Settings on four arrow downs from Play', async () => {
		render(<HomeActions />);
		await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
		expect(selected()).toMatch(/^Settings/);
	});

	it('wraps round to Play on arrow down from Settings', async () => {
		render(<HomeActions />);
		await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}');
		expect(selected()).toMatch(/^Play/);
	});

	it('wraps round to Settings on arrow up from Play', async () => {
		render(<HomeActions />);
		await userEvent.keyboard('{ArrowUp}');
		expect(selected()).toMatch(/^Settings/);
	});

	it('opens the selected row, Play, on Enter with nothing focused', async () => {
		render(<HomeActions />);
		await userEvent.keyboard('{Enter}');
		expect(push).toHaveBeenCalledWith('/ladder');
	});
});

// Custom Match plays its opening only when it's opened from here
// (pseudocode: test/custom-match-page-test-pseudo.md, "The opening plays...").
describe('home menu sets off the Custom Match opening', () => {
	afterEach(() => sessionStorage.clear());
	const marked = () => sessionStorage.getItem('lb-cm-intro') === '1';

	it('sets it off when Custom Match is clicked', async () => {
		render(<HomeActions />);
		await userEvent.click(link('Custom Match'));
		expect(marked()).toBe(true);
	});

	it('sets it off when Custom Match is opened with Enter', async () => {
		render(<HomeActions />);
		await userEvent.keyboard('{ArrowDown}');
		(document.activeElement as HTMLElement | null)?.blur();
		await userEvent.keyboard('{Enter}');
		expect(marked()).toBe(true);
	});

	it('does not set it off from the other rows', async () => {
		render(<HomeActions />);
		await userEvent.click(link('Play'));
		await userEvent.click(link('Practice'));
		expect(marked()).toBe(false);
	});
});
