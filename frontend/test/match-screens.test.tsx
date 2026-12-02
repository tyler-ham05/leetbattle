// Match screens: ranks on the Ladder seats, a clearer ban vote, and points per
// question on the result screen. Pseudocode: test/match-screens-test-pseudo.md.
// Mock-up: https://claude.ai/artifact/Sntshx5pJfv9bJZpFkwtWr (without the averages).
//
// Nothing here reaches a backend: the auth context and the queue socket are
// fakes, AuthService's GET /users/:id is the mocked getUser below, and the
// ban and result screens only get props.
import * as fs from 'fs';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const mocks = vi.hoisted(() => ({
	useQueueSocket: vi.fn(),
	getUser: vi.fn(),
	push: vi.fn(),
	// The signed-in player: Ada (u1), Bronze II at 182.
	user: { id: 'u1', email: 'ada@example.com', name: 'Ada', emailVerified: true, createdAt: '2026-01-01T00:00:00Z', rating: 182, league: 'Bronze II' },
}));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push, replace: vi.fn() }) }));
vi.mock('../app/login/context', () => ({ useAuth: () => ({ user: mocks.user, isLoading: false }) }));
vi.mock('../app/ladder/socket-context', async (importOriginal) => ({
	...(await importOriginal<typeof import('../app/ladder/socket-context')>()),
	useQueueSocket: () => mocks.useQueueSocket(),
}));
// Only the profile look-up is faked; it stands in for GET /users/:id.
vi.mock('../app/login/controller', async (importOriginal) => ({
	...(await importOriginal<typeof import('../app/login/controller')>()),
	AuthAPIService: class {
		getUser(id: string) {
			return mocks.getUser(id);
		}
	},
}));

import LadderPage from '../app/ladder/page';
import BanScreen from '../app/game/components/ban-screen';
import ResultScreen from '../app/game/components/result-screen';

// ---------------------------------------------------------------- Ladder

const BOB = { userId: 'u2', displayName: 'Bob' };
// The ranks GET /users/:id answers with, by user id.
const PROFILES: Record<string, { league: string; rating: number }> = {
	u2: { league: 'Silver I', rating: 312 },
	r1: { league: 'Silver II', rating: 418 },
	r2: { league: 'Bronze I', rating: 118 },
};

interface QueueOptions {
	queue?: '1v1' | '2v2' | '3v3' | null;
	counts?: number;
	party?: { partyId: string; members: { userId: string; displayName: string }[]; queuedBy: string | null } | null;
	matched?: Record<string, unknown> | null;
}

function configureQueue({ queue = null, counts = 0, party = null, matched = null }: QueueOptions = {}) {
	mocks.useQueueSocket.mockReturnValue({
		socket: { connected: true, emit: vi.fn() },
		connected: true,
		queue: { queue, counts: { '1v1': counts, '2v2': counts, '3v3': counts } },
		party,
		matched,
		error: null,
		connect: vi.fn(),
	});
}

// Ada and Bob in a party, not queued yet.
const withBob = () => configureQueue({ party: { partyId: 'p1', members: [{ userId: 'u1', displayName: 'Ada' }, BOB], queuedBy: null } });
// A 2v2 just matched: Ada and Bob against Cy (r1) and Dee (r2).
const MATCHED = { gameId: 'game-1', yourTeam: ['Ada', 'Bob'], rivals: ['Cy', 'Dee'], yourTeamIds: ['u1', 'u2'], rivalIds: ['r1', 'r2'] };

// Lets pending look-ups (resolved or rejected promises) finish.
const settled = () => act(async () => {
	await new Promise((resolve) => setTimeout(resolve, 0));
});

const column = (name: 'Your team' | 'Rivals') => screen.getByRole('complementary', { name, hidden: true });
const seat = (name: 'Your team' | 'Rivals', index: number) => column(name).querySelectorAll<HTMLElement>('[data-seat]')[index];

describe('Ladder: every seated player\'s rank', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mocks.getUser.mockImplementation((id: string) => Promise.resolve(PROFILES[id] ? { id, ...PROFILES[id] } : null));
		configureQueue();
	});
	afterEach(() => cleanup());

	// The big rank in the middle of the Ladder is the player's own.
	it('shows no rank on the player\'s own seat', () => {
		render(<LadderPage />);
		expect(seat('Your team', 0).querySelector('[data-seat-rank]')).toBeNull();
	});

	it('never looks the player\'s own rank up in AuthService', async () => {
		withBob();
		render(<LadderPage />);
		// Bob's rank arriving shows the look-ups have run.
		await screen.findByText('Silver I');
		expect(mocks.getUser).not.toHaveBeenCalledWith('u1');
	});

	it('shows a party member\'s league, looked up by their user id', async () => {
		withBob();
		render(<LadderPage />);
		await waitFor(() => expect(seat('Your team', 1).querySelector('[data-seat-rank]')?.textContent).toContain('Silver I'));
	});

	it('shows a party member\'s rating', async () => {
		withBob();
		render(<LadderPage />);
		await waitFor(() => expect(seat('Your team', 1).querySelector('[data-seat-rank]')?.textContent).toContain('312'));
	});

	it('shows a rival\'s league once matched, looked up by the id in rivalIds', async () => {
		configureQueue({ matched: MATCHED });
		render(<LadderPage />);
		await waitFor(() => expect(seat('Rivals', 0).querySelector('[data-seat-rank]')?.textContent).toContain('Silver II'));
	});

	it('shows a rival\'s rating once matched', async () => {
		configureQueue({ matched: MATCHED });
		render(<LadderPage />);
		await waitFor(() => expect(seat('Rivals', 1).querySelector('[data-seat-rank]')?.textContent).toContain('118'));
	});

	it('looks each player up once, however often the seats re-render', async () => {
		withBob();
		const { rerender } = render(<LadderPage />);
		await screen.findByText('Silver I');
		rerender(<LadderPage />);
		rerender(<LadderPage />);
		expect(mocks.getUser.mock.calls.filter(([id]) => id === 'u2')).toHaveLength(1);
	});

	it('shows no rank on a seat that is still searching', () => {
		// Ada alone in the 2v2 queue: both rival seats are searching.
		configureQueue({ queue: '2v2', counts: 1 });
		render(<LadderPage />);
		expect(column('Rivals').querySelectorAll('[data-seat-rank]')).toHaveLength(0);
	});

	it('shows no rank on a "Player found" seat', () => {
		// Three in the 2v2 queue: the first rival seat is filled but not named yet.
		configureQueue({ queue: '2v2', counts: 3 });
		render(<LadderPage />);
		expect(seat('Rivals', 0).querySelector('[data-seat-rank]')).toBeNull();
	});

	it('still shows the name, with no rank, when a look-up fails', async () => {
		mocks.getUser.mockRejectedValue(new Error('down'));
		withBob();
		render(<LadderPage />);
		await settled();
		expect(seat('Your team', 1).querySelector('[data-seat-rank]')).toBeNull();
	});

	it('shows names only on the rival seats when queue:matched has no ids', () => {
		configureQueue({ matched: { gameId: 'game-1', yourTeam: ['Ada', 'Bob'], rivals: ['Cy', 'Dee'] } });
		render(<LadderPage />);
		expect(column('Rivals').querySelectorAll('[data-seat-rank]')).toHaveLength(0);
	});

	it('shows a party member\'s league emblem, named after their league', async () => {
		withBob();
		render(<LadderPage />);
		expect(await within(seat('Your team', 1)).findByRole('img', { name: 'Silver I', hidden: true })).toBeTruthy();
	});

	it('draws a seat\'s emblem under 64px, so its chevrons stay bold', async () => {
		withBob();
		render(<LadderPage />);
		const emblem = await within(seat('Your team', 1)).findByRole('img', { name: 'Silver I', hidden: true });
		expect(Number(emblem.getAttribute('width'))).toBeLessThan(64);
	});

	it('writes the rank line in the main font, with natural digit spacing', async () => {
		withBob();
		render(<LadderPage />);
		await screen.findByText('Silver I');
		expect(seat('Your team', 1).querySelector('[data-seat-rank]')?.className).not.toMatch(/font-mono|tabular-nums/);
	});

	it('shows no average rating', () => {
		configureQueue({ matched: MATCHED });
		render(<LadderPage />);
		expect(screen.queryByText(/average/i)).toBeNull();
	});
});

describe('Ladder: the seats stay up long enough to read the rivals\' ranks', () => {
	const advance = (ms: number) => act(() => {
		vi.advanceTimersByTime(ms);
	});

	beforeEach(() => {
		vi.clearAllMocks();
		mocks.getUser.mockResolvedValue(null);
		vi.useFakeTimers();
		configureQueue({ matched: MATCHED });
	});
	afterEach(() => {
		cleanup();
		vi.useRealTimers();
	});

	it('keeps the seats up for longer than 0.6 seconds', () => {
		render(<LadderPage />);
		advance(1100);
		expect(screen.queryByTestId('match-start')).toBeNull();
	});

	it('shows the match-start screen after 1.2 seconds', () => {
		render(<LadderPage />);
		advance(1200);
		expect(screen.getByTestId('match-start')).toBeTruthy();
	});

	it('does not open the game before 4 seconds', () => {
		render(<LadderPage />);
		advance(3900);
		expect(mocks.push).not.toHaveBeenCalled();
	});

	it('opens the game 2.8 seconds after the match-start screen (4 seconds in all)', () => {
		render(<LadderPage />);
		advance(4000);
		expect(mocks.push).toHaveBeenCalledWith('/game/game-1');
	});
});

// ---------------------------------------------------------------- Ladder background

// The giant team size behind the Ladder, for a size ('1v1', ...), and its three letters.
const giant = (size: string) => Array.from(document.querySelectorAll<HTMLElement>('.lb-lad-giant')).find((el) => el.textContent === size) as HTMLElement;
const letters = (size: string) => Array.from(giant(size).children) as HTMLElement[];

describe('Ladder background: the digits look evenly spaced', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		configureQueue();
	});
	afterEach(() => cleanup());

	it('nudges the 1v1 digits right by 0.04em', () => {
		render(<LadderPage />);
		expect(letters('1v1')[0].style.getPropertyValue('--lb-nudge')).toBe('0.04em');
	});

	it('nudges the 2v2 digits right by 0.01em', () => {
		render(<LadderPage />);
		expect(letters('2v2')[2].style.getPropertyValue('--lb-nudge')).toBe('0.01em');
	});

	it('does not nudge the 3v3 digits', () => {
		render(<LadderPage />);
		expect(letters('3v3')[0].style.getPropertyValue('--lb-nudge')).toBe('');
	});

	it('never nudges the "v"', () => {
		render(<LadderPage />);
		expect(letters('1v1')[1].style.getPropertyValue('--lb-nudge')).toBe('');
	});

	it('moves a shown size\'s digits to their nudge', () => {
		const css = fs.readFileSync(path.resolve(__dirname, '../app/globals.css'), 'utf8');
		expect(css).toContain('.lb-lad-giant[data-on="true"] > span { transform: translateX(var(--lb-nudge, 0)); }');
	});

	it('keeps the nudge with reduced motion', () => {
		const css = fs.readFileSync(path.resolve(__dirname, '../app/globals.css'), 'utf8');
		expect(css).toContain('.lb-lad-giant > span { transform: translateX(var(--lb-nudge, 0)) !important; transition: none; }');
	});
});

// ---------------------------------------------------------------- Ban vote

const GRACE = { userId: 'u2', displayName: 'Grace' };
const ADA_VOTE = { userId: 'u1', displayName: 'Ada' };

// Five questions, as a 1v1 or 2v2 votes on; three are played.
const problems = (votes: Record<number, { userId: string; displayName: string }[]> = {}) => Array.from({ length: 5 }, (_, i) => ({
	taskId: `question-${i + 1}`,
	questionId: i + 1,
	difficulty: 'Easy',
	topics: ['Array'],
	votes: votes[i + 1] ?? [],
	pickedBy: { a: null, b: null },
}));
const bans = { perTeam: 1, questionsInPlay: 3, votesCast: 0, voters: 2, revealSecondsRemaining: 0, banned: [] };
const onVote = vi.fn();

function renderBan(pool = problems(), state: typeof bans = bans) {
	return render(<BanScreen problems={pool} bans={state} myTeam="a" onVote={onVote} />);
}
const card = (position: number) => screen.getAllByRole('listitem')[position - 1];

describe('Ban vote: fewer words', () => {
	beforeEach(() => vi.clearAllMocks());
	afterEach(() => cleanup());

	it('reads "Ban a question" as its heading', () => {
		renderBan();
		expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Ban a question');
	});

	it('says each team bans one and you play the three left', () => {
		renderBan();
		expect(screen.getByText('Each team bans one. You play the three left.')).toBeTruthy();
	});

	it('takes the number left from the game state', () => {
		renderBan(problems(), { ...bans, questionsInPlay: 4 });
		expect(screen.getByText(/the four left/)).toBeTruthy();
	});

	// Match screens: the game page shows the heading itself; on its own the screen still has it.
	it('keeps its own "Ban a question" heading when no page heading is around it', () => {
		renderBan();
		expect(screen.getAllByRole('heading', { name: 'Ban a question' })).toHaveLength(1);
	});

	it('labels a question "Q1"', () => {
		renderBan();
		expect(screen.getAllByTestId('question-label')[0].textContent).toBe('Q1');
	});

	it('keeps the status sentence for screen readers only', () => {
		renderBan();
		expect(screen.getByRole('status').className).toContain('sr-only');
	});
});

describe('Ban vote: a real Ban button', () => {
	beforeEach(() => vi.clearAllMocks());
	afterEach(() => cleanup());

	it('shows a Ban button on a question the player can vote on', () => {
		renderBan();
		expect(within(card(1)).getByRole('button').textContent).toBe('Ban');
	});

	it('names the Ban button after its question for screen readers', () => {
		renderBan();
		expect(screen.getByRole('button', { name: 'Ban question 1' })).toBeTruthy();
	});

	it('sends the vote for the question whose Ban was clicked', async () => {
		renderBan();
		await userEvent.click(screen.getByRole('button', { name: 'Ban question 2' }));
		expect(onVote).toHaveBeenCalledWith(2);
	});

	it('gives the Ban button a red-tinted fill', () => {
		renderBan();
		expect(screen.getByRole('button', { name: 'Ban question 1' }).className).toMatch(/bg-danger\/\d+/);
	});

	it('gives the Ban button a solid red border', () => {
		renderBan();
		expect(screen.getByRole('button', { name: 'Ban question 1' }).className).toMatch(/border-danger/);
	});

	it('reads "Your ban" on the question the player voted for', () => {
		renderBan(problems({ 1: [ADA_VOTE] }));
		expect(within(card(1)).getByRole('button').textContent).toBe('Your ban');
	});

	it('gives the question the player voted for a red border', () => {
		renderBan(problems({ 1: [ADA_VOTE] }));
		expect(card(1).className).toContain('border-danger');
	});

	it('shows a teammate\'s name, then "voted", on the question they voted for', () => {
		renderBan(problems({ 4: [GRACE] }));
		expect(card(4).textContent).toContain('Grace voted');
	});

	it('shows one bar per voter', () => {
		renderBan();
		expect(screen.getAllByTestId('vote-bar')).toHaveLength(2);
	});

	it('fills one bar for each vote in', () => {
		renderBan(problems({ 4: [GRACE] }), { ...bans, votesCast: 1 });
		expect(screen.getAllByTestId('vote-bar').filter((bar) => bar.getAttribute('data-filled') === 'true')).toHaveLength(1);
	});

	it('puts five questions in one row on a wide screen', () => {
		renderBan();
		expect(screen.getByRole('list', { name: 'Questions' }).className).toContain('xl:grid-cols-5');
	});
});

// ---------------------------------------------------------------- Result

// Your team (a) won 240 to 150 on three questions.
const POOL = [
	{ taskId: 'neither-minimum-nor-maximum', questionId: 1, difficulty: 'Easy', topics: [], votes: [], pickedBy: { a: null, b: null } },
	{ taskId: 'reverse-linked-list', questionId: 2, difficulty: 'Easy', topics: [], votes: [], pickedBy: { a: null, b: null } },
	{ taskId: 'maximum-alternating-subarray-sum', questionId: 3, difficulty: 'Medium', topics: [], votes: [], pickedBy: { a: null, b: null } },
];
const QUESTION_POINTS = {
	a: {
		'neither-minimum-nor-maximum': { points: 150, passed: 10, total: 10 },
		'reverse-linked-list': { points: 90, passed: 6, total: 10 },
	},
	b: {
		'neither-minimum-nor-maximum': { points: 105, passed: 7, total: 10 },
		'reverse-linked-list': { points: 45, passed: 3, total: 10 },
	},
};

function renderResult() {
	render(
		<ResultScreen
			result={{ winner: 'a', reason: 'time' }}
			myTeam="a"
			scores={{ a: 240, b: 150 }}
			players={[]}
			pool={POOL}
			solved={{ a: ['neither-minimum-nor-maximum'], b: [] }}
			questionPoints={QUESTION_POINTS}
		/>,
	);
}
const table = () => screen.getByRole('table', { name: 'Questions' });
// The row for question n (1-based), and its cells: [your team, rival team].
const row = (n: number) => within(table()).getAllByRole('row')[n];
const cells = (n: number) => within(row(n)).getAllByRole('cell');
const totalRow = () => within(table()).getByRole('row', { name: /Total/ });
// The Total row's two team cells, after its "Total" label: [your team, rival team].
const totals = () => within(totalRow()).getAllByRole('cell').slice(1);

describe('Result: points per question', () => {
	afterEach(() => cleanup());

	it('shows the points each team earned on a question', () => {
		renderResult();
		expect(cells(2)[1].textContent).toContain('45');
	});

	it('reads "Solved" under the points of a solved question', () => {
		renderResult();
		expect(cells(1)[0].textContent).toBe('150Solved');
	});

	it('reads "6 of 10 tests" under the points of a question scored without solving', () => {
		renderResult();
		expect(cells(2)[0].textContent).toBe('906 of 10 tests');
	});

	it('shows "–" for a question a team did not score on', () => {
		renderResult();
		expect(cells(3)[0].textContent).toBe('–');
	});

	it('shows each question\'s difficulty', () => {
		renderResult();
		expect(within(row(3)).getByRole('rowheader').textContent).toContain('Medium');
	});

	it('shows what each question is worth', () => {
		renderResult();
		expect(within(row(3)).getByRole('rowheader').textContent).toContain('Worth 300');
	});

	it('shows the rival team\'s total in the Total row', () => {
		renderResult();
		expect(totals()[1].textContent).toBe('150');
	});

	it('makes each team\'s total its final score', () => {
		renderResult();
		expect(totals()[0].textContent).toBe('240');
	});

	it('writes a team\'s points in its colour', () => {
		renderResult();
		expect(cells(1)[0].querySelector('[data-points]')?.className).toContain('text-primary');
	});

	it('writes the losing team\'s total in the muted colour', () => {
		renderResult();
		expect(totals()[1].className).toContain('text-muted');
	});

	it('writes the points in the main font, with natural digit spacing', () => {
		renderResult();
		expect(cells(1)[0].querySelector('[data-points]')?.className).not.toMatch(/font-mono|tabular-nums/);
	});
});
