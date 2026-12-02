// US-10 UI fixes: the question tabs have one highlight that slides from 1 to 2
// to 3 (pseudocode: test/us-10-ui-fixes-test-pseudo.md, "Question tabs").
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';

const editorMocks = vi.hoisted(() => ({ useEditor: vi.fn() }));
vi.mock('../app/editor/context', () => ({ useEditor: () => editorMocks.useEditor() }));

import QuestionNavigation from '../app/editor/components/question-navigation';

const questions = [
	{ question_id: 20, difficulty: 'Easy' },
	{ question_id: 21, difficulty: 'Medium' },
	{ question_id: 22, difficulty: 'Hard' },
];

function showing(index: number) {
	editorMocks.useEditor.mockReturnValue({ questions, currentQuestion: questions[index], setCurrentQuestion: vi.fn() });
	return render(<QuestionNavigation />).container;
}
const highlights = (container: HTMLElement) => container.querySelectorAll<HTMLElement>('[data-question-highlight]');

afterEach(() => cleanup());

describe('the highlight under the tabs', () => {
	it('is one element, not one on each tab', () => {
		expect(highlights(showing(0))).toHaveLength(1);
	});

	it('sits under the first tab when the first question is open', () => {
		expect(highlights(showing(0))[0].style.transform).toBe('translateX(calc(0 * (100% + 0.25rem)))');
	});

	it('moves one tab along when the second question is open', () => {
		expect(highlights(showing(1))[0].style.transform).toBe('translateX(calc(1 * (100% + 0.25rem)))');
	});

	it('moves two tabs along when the third question is open', () => {
		expect(highlights(showing(2))[0].style.transform).toBe('translateX(calc(2 * (100% + 0.25rem)))');
	});

	// A third of the strip once the padding (0.5rem) and the two gaps (0.5rem)
	// are taken off; jsdom writes the calc() back in this equivalent form.
	it('is as wide as one tab', () => {
		expect(highlights(showing(0))[0].style.width).toBe('calc(0.3333333333333333 * (100% - 0.5rem - 0.5rem))');
	});

	it('slides with a transition instead of jumping', () => {
		expect(highlights(showing(0))[0].className).toContain('transition-transform');
	});

	it('is hidden from screen readers', () => {
		expect(highlights(showing(0))[0].getAttribute('aria-hidden')).toBe('true');
	});

	it('is not drawn when no question is open', () => {
		editorMocks.useEditor.mockReturnValue({ questions, currentQuestion: undefined, setCurrentQuestion: vi.fn() });
		expect(highlights(render(<QuestionNavigation />).container)).toHaveLength(0);
	});
});
