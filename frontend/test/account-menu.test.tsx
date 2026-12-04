// US-10 UI fixes: the account menu lists the ways to play on every page but
// the home screen, which already lists them (pseudocode:
// test/us-10-ui-fixes-test-pseudo.md, "The account menu").
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeUser } from './helpers';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock('../app/login/context', () => ({
	useAuth: () => ({ user: fakeUser, logout: vi.fn(), isLoading: false }),
}));

import UserMenu from '../app/_home/components/user-menu';

// The menu reads the page it is opened on from the address bar.
function openOn(path: string) {
	window.history.pushState({}, '', path);
	render(<UserMenu />);
	return userEvent.click(screen.getByRole('button', { name: 'Account menu' }));
}
const entries = () => [...screen.getAllByRole('link'), screen.getByRole('button', { name: 'Log out' })].map((item) => item.textContent);

beforeEach(() => {
	vi.clearAllMocks();
});
afterEach(() => {
	cleanup();
	window.history.pushState({}, '', '/');
});

describe('on the home page', () => {
	it('lists Profile, Settings and Log out only', async () => {
		await openOn('/');
		expect(entries()).toEqual(['Profile', 'Settings', 'Log out']);
	});
});

describe('on any other page', () => {
	it('lists Play, Custom Match and Practice before Profile, Settings and Log out', async () => {
		await openOn('/profile');
		expect(entries()).toEqual(['Play', 'Custom Match', 'Practice', 'Profile', 'Settings', 'Log out']);
	});

	it('opens the Ladder from Play', async () => {
		await openOn('/profile');
		expect(screen.getByRole('link', { name: 'Play' }).getAttribute('href')).toBe('/ladder');
	});

	it('opens /lobby from Custom Match', async () => {
		await openOn('/profile');
		expect(screen.getByRole('link', { name: 'Custom Match' }).getAttribute('href')).toBe('/lobby');
	});

	it('opens /editor from Practice', async () => {
		await openOn('/profile');
		expect(screen.getByRole('link', { name: 'Practice' }).getAttribute('href')).toBe('/editor');
	});

	it('marks the page the player is on as current', async () => {
		await openOn('/lobby/K7QM');
		expect(within(screen.getByRole('navigation', { name: 'Play' })).getByRole('link', { current: 'page' }).textContent).toBe('Custom Match');
	});

	it('marks Settings as current on /settings', async () => {
		await openOn('/settings');
		expect(within(screen.getByRole('navigation', { name: 'Account' })).getByRole('link', { current: 'page' }).textContent).toBe('Settings');
	});

	it('marks no play page as current on a page that is not one', async () => {
		await openOn('/profile');
		expect(within(screen.getByRole('navigation', { name: 'Play' })).queryByRole('link', { current: 'page' })).toBeNull();
	});
});
