// The Submit result pane, the practice solve moment, the Run/Submit shortcut
// hint and the 1v1 solved line. Pseudocode: test/submit-pane-test-pseudo.md.
// Nothing here talks to a service: fetch, the socket and the auth context are mocked.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fakeUser, jsonResponse, stubFetch, threeProblems } from './helpers';

// Monaco needs a real browser; a textarea with the same contract stands in.
vi.mock('@monaco-editor/react', () => ({
	default: ({ value, onChange }: { value: string; onChange: (_v: string) => void }) => (
		<textarea data-testid="monaco" value={value} onChange={(e) => onChange(e.target.value)} />
	),
}));
vi.mock('socket.io-client', () => ({
	io: () => ({ on: vi.fn(), off: vi.fn(), emit: vi.fn(), connect: vi.fn(), disconnect: vi.fn() }),
}));
vi.mock('../app/login/context', () => ({ useAuth: () => ({ user: fakeUser, isLoading: false }) }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

import EditorPage from '../app/editor/page';
import Tooltip from '../app/_shared/tooltip';
import ScoreFeed from '../app/game/components/score-feed';

const CODE_URL = 'http://127.0.0.1:4001';
const accepted = { verdict: 'Accepted', passed: 3, total: 3, case: null, expected: null, response: null, cases: [] };
const wrong = { verdict: 'Wrong Answer', passed: 1, total: 3, case: '[2]', expected: '2', response: '5', cases: [] };
const runCases = [
	{ verdict: 'Accepted', expected: '1', response: '1', stdout: '', stderr: '' },
	{ verdict: 'Accepted', expected: '2', response: '2', stdout: '', stderr: '' },
];

// Serves the problems; Submit answers each of `submits` in turn, Run answers runCases.
function serve(...submits: object[]) {
	const queue = [...submits];
	stubFetch((url) => {
		if (url === `${CODE_URL}/solution`) return jsonResponse(runCases);
		if (url.startsWith(`${CODE_URL}/solution/`)) return jsonResponse(queue.shift() ?? accepted);
		return jsonResponse(threeProblems);
	});
}

async function openEditor(...submits: object[]) {
	serve(...submits);
	render(<EditorPage />);
	await screen.findByRole('heading', { name: /1\. Problem Number 1/ });
}

// Clicks Submit and waits for the result pane.
async function submit() {
	await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
	return screen.findByRole('region', { name: 'Submission result' });
}

beforeEach(() => vi.unstubAllGlobals());
afterEach(() => {
	cleanup();
	vi.useRealTimers();
});

describe('the Submit result takes over the question pane', () => {
	it('shows the result before the editor in the page', async () => {
		await openEditor(wrong);
		const result = await submit();
		expect(Boolean(result.compareDocumentPosition(screen.getByTestId('monaco')) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
	});

	it('hides the question description', async () => {
		await openEditor(wrong);
		await submit();
		expect(screen.queryByRole('heading', { name: /1\. Problem Number 1/ })).toBeNull();
	});

	it('keeps the question number tabs', async () => {
		await openEditor(wrong);
		await submit();
		expect(screen.getByRole('button', { name: '2' })).toBeTruthy();
	});

	it('gives the result a close button', async () => {
		await openEditor(wrong);
		const result = await submit();
		expect(within(result).getByRole('button', { name: 'Close submission result' })).toBeTruthy();
	});

	it('removes the result when the close button is clicked', async () => {
		await openEditor(wrong);
		const result = await submit();
		await userEvent.click(within(result).getByRole('button', { name: 'Close submission result' }));
		expect(screen.queryByRole('region', { name: 'Submission result' })).toBeNull();
	});

	it('shows the question description again when the close button is clicked', async () => {
		await openEditor(wrong);
		const result = await submit();
		await userEvent.click(within(result).getByRole('button', { name: 'Close submission result' }));
		expect(screen.getByRole('heading', { name: /1\. Problem Number 1/ })).toBeTruthy();
	});

	it('closes the Submit result when the code is run', async () => {
		await openEditor(wrong);
		await submit();
		await userEvent.click(screen.getByRole('button', { name: 'Run' }));
		await screen.findAllByText('Accepted');
		expect(screen.queryByRole('region', { name: 'Submission result' })).toBeNull();
	});

	it('still shows the Run result on the case tabs after a Run', async () => {
		await openEditor(wrong);
		await submit();
		await userEvent.click(screen.getByRole('button', { name: 'Run' }));
		expect((await screen.findAllByText('Your output')).length).toBeGreaterThan(0);
	});
});

describe('the solve moment in practice', () => {
	it('plays on the first Accepted Submit, reading Solved', async () => {
		await openEditor(accepted);
		await submit();
		// The slice draws the word once per half, so more than one match is fine.
		expect(within(await screen.findByTestId('solve-moment')).getAllByText('Solved').length).toBeGreaterThan(0);
	});

	it('names the question in the solve moment', async () => {
		await openEditor(accepted);
		await submit();
		expect(within(await screen.findByTestId('solve-moment')).getAllByText('Q1').length).toBeGreaterThan(0);
	});

	it('does not play on a Wrong Answer Submit', async () => {
		await openEditor(wrong);
		await submit();
		expect(screen.queryByTestId('solve-moment')).toBeNull();
	});

	it('does not play again when an already solved question is solved again', async () => {
		await openEditor(accepted, accepted);
		const first = await submit();
		const moment = await screen.findByTestId('solve-moment');
		await userEvent.click(within(first).getByRole('button', { name: 'Close submission result' }));
		await act(async () => {
			await new Promise((resolve) => setTimeout(resolve, 2400));
		});
		expect(moment.isConnected).toBe(false);
		await submit();
		expect(screen.queryByTestId('solve-moment')).toBeNull();
	}, 10_000);
});

describe('the Run and Submit shortcut hint', () => {
	it('shows within 150ms of hovering Submit', async () => {
		await openEditor();
		vi.useFakeTimers();
		fireEvent.pointerEnter(screen.getByRole('button', { name: 'Submit' }));
		act(() => {
			vi.advanceTimersByTime(150);
		});
		expect(screen.getByRole('tooltip').textContent).toMatch(/Shift Enter/);
	});

	it('leaves other tooltips on their longer wait', () => {
		vi.useFakeTimers();
		render(<Tooltip label="Account"><button type="button">menu</button></Tooltip>);
		fireEvent.pointerEnter(screen.getByRole('button', { name: 'menu' }));
		act(() => {
			vi.advanceTimersByTime(150);
		});
		expect(screen.queryByRole('tooltip')).toBeNull();
	});
});

describe('the solved line in a 1v1', () => {
	const pool = [{ taskId: 'two-sum', questionId: 1, difficulty: 'Easy', topics: [], votes: [], pickedBy: { a: null, b: null } }];
	const NONE = { a: [] as string[], b: [] as string[] };

	// Renders the feed with nothing solved, then a new state: returns nothing, the line is read from the screen.
	function feed(solo: boolean, solved: { a: string[]; b: string[] }) {
		const { rerender } = render(<ScoreFeed pool={pool} solved={NONE} myTeam="a" solo={solo} />);
		rerender(<ScoreFeed pool={pool} solved={solved} myTeam="a" solo={solo} />);
	}

	it('says "You solved Q1" when the player solves it', () => {
		feed(true, { a: ['two-sum'], b: [] });
		expect(screen.getByText('You solved Q1')).toBeTruthy();
	});

	it('says "Rival solved Q1" when the rival solves it', () => {
		feed(true, { a: [], b: ['two-sum'] });
		expect(screen.getByText('Rival solved Q1')).toBeTruthy();
	});

	it('still says "Your team solved Q1" when it is not a 1v1', () => {
		feed(false, { a: ['two-sum'], b: [] });
		expect(screen.getByText('Your team solved Q1')).toBeTruthy();
	});
});
