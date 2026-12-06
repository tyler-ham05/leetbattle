// UI fixes (round 2): pseudocode in test/us-10-ui-fixes-2-test-pseudo.md.
//
// The home menu's Play row marks the Ranked opening, the rank bar stands
// still, small capital labels use the app's font, and Ranked's pen wipe is
// quicker than Custom Match's. No test here reaches a service.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import fs from 'node:fs';
import path from 'node:path';
import { fakeUser } from './helpers';

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock('../app/login/context', () => ({ useAuth: () => ({ user: fakeUser, isLoading: false }) }));

import HomeActions from '../app/_home/components/home-actions';

const css = fs.readFileSync(path.join(__dirname, '../app/globals.css'), 'utf8');

// The text of the CSS rule whose selector is exactly `selector`.
function rule(selector: string): string {
	const start = css.indexOf(`${selector} {`);
	return start === -1 ? '' : css.slice(start, css.indexOf('}', start) + 1);
}

beforeEach(() => {
	sessionStorage.clear();
	// jsdom has no matchMedia.
	vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
});
afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

describe('the home menu', () => {
	it('marks the Ranked opening when Play is clicked', async () => {
		render(<HomeActions />);
		const play = within(screen.getByRole('list', { name: 'Menu' })).getAllByRole('link')[0];
		play.addEventListener('click', (event) => event.preventDefault());
		await userEvent.click(play);
		expect(sessionStorage.getItem('lb-play-intro')).toBe('1');
	});

	it('still marks the Custom Match opening when Custom Match is clicked', async () => {
		render(<HomeActions />);
		const custom = within(screen.getByRole('list', { name: 'Menu' })).getAllByRole('link')[1];
		custom.addEventListener('click', (event) => event.preventDefault());
		await userEvent.click(custom);
		expect(sessionStorage.getItem('lb-cm-intro')).toBe('1');
	});
});

describe('the profile rank bar', () => {
	it('does not grow in when the page opens', () => {
		expect(rule('.lb-pc-fill')).not.toContain('animation');
	});

	it('has no shine running along it', () => {
		expect(rule('.lb-pc-fill::after')).not.toContain('animation');
	});
});

describe('small capital labels', () => {
	it('use the app font on the profile (Joined, Wins, Rating, Last 10 matches)', () => {
		expect(rule('.lb-pc-cap')).toContain('font-family: var(--font-sans)');
	});

	it('use the app font for the league under the player card name', () => {
		expect(rule('.lb-pc-card-league')).toContain('font-family: var(--font-sans)');
	});

	it('use the app font for the team names on the match start screen', () => {
		expect(rule('.lb-ms-row')).toContain('font-family: var(--font-sans)');
	});
});

describe('Ranked\'s pen wipe', () => {
	it('writes the word in 0.55s', () => {
		expect(rule('.lb-cm-word.lb-play-fast')).toContain('animation-duration: 0.55s');
	});

	it('starts with no delay', () => {
		expect(rule('.lb-cm-word.lb-play-fast')).toContain('animation-delay: 0s');
	});
});
