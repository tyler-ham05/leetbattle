'use client';
import { useEditor } from '../context';
import OutputBlock, { isErrorVerdict } from './output-block';

// The Submit result, shown in place of the question description (like LeetCode)
// so it has room and never changes the height of the right column. The X goes
// back to the description.
export default function SubmissionResult() {
	const { submitResult, closeSubmitResult } = useEditor();

	if (!submitResult) {
		return null;
	}

	const accepted = submitResult.verdict === 'Accepted';
	// An error (not a wrong answer) has no output to compare: show its traceback instead.
	const errored = !accepted && isErrorVerdict(submitResult.verdict);
	const failingCase = submitResult.cases?.at(-1);

	return (
		<section aria-label="Submission result" className="h-full overflow-y-auto px-6 pb-6 text-sm text-ink">
			<div className="flex items-start justify-between gap-4">
				<div>
					<h2 className={`text-xl font-semibold ${accepted ? 'text-primary' : 'text-danger'}`}>{submitResult.verdict}</h2>
					{/* Submit stops at the first failure, so the case after the passed ones is it. */}
					{!accepted && <p className="mt-1 text-xs text-muted">Failed on case {submitResult.passed + 1} of {submitResult.total}</p>}
				</div>
				<button
					type="button"
					aria-label="Close submission result"
					onClick={closeSubmitResult}
					className="rounded-md px-2 py-1 text-lg leading-none text-muted hover:bg-raised hover:text-ink"
				>
					×
				</button>
			</div>
			<div className="mt-4 space-y-3">
				<OutputBlock label="Passed">{submitResult.passed} / {submitResult.total}</OutputBlock>
				{submitResult.case !== null && <OutputBlock label="Input">{submitResult.case}</OutputBlock>}
				{!errored && submitResult.expected !== null && <OutputBlock label="Expected">{submitResult.expected}</OutputBlock>}
				{!errored && submitResult.response !== null && <OutputBlock label="Your output">{submitResult.response}</OutputBlock>}
				{errored && <OutputBlock label="Error">{failingCase?.stderr || submitResult.response || ''}</OutputBlock>}
			</div>
		</section>
	);
}
