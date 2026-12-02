'use client';
import { useEditor } from '../context';

export default function QuestionNavigation() {
	const { currentQuestion, setCurrentQuestion, questions, questionStatus } = useEditor();
	const count = questions.length;
	const at = questions.findIndex((question) => question.question_id === currentQuestion?.question_id);

	return (
		<div className="relative mb-5 flex w-full gap-1 rounded-lg border border-line bg-surface p-1 text-sm">
			{/* One highlight slides to the chosen number instead of each tab switching its own. */}
			{at >= 0 && (
				<span
					aria-hidden="true"
					data-question-highlight=""
					className="absolute top-1 bottom-1 left-1 rounded-md bg-raised transition-transform duration-300 ease-[cubic-bezier(0.2,0.7,0.2,1)] motion-reduce:transition-none"
					style={{
						width: `calc((100% - 0.5rem - ${(count - 1) * 0.25}rem) / ${count})`,
						transform: `translateX(calc(${at} * (100% + 0.25rem)))`,
					}}
				/>
			)}
			{questions.map((question, index) => {
				const selected = index === at;
				// Solved: the number in the primary color. Submitted but not
				// solved: muted and underlined. Nothing else marks it.
				const status = questionStatus?.[question.question_id];
				const idleColor = selected ? 'text-ink' : 'text-muted hover:text-ink';
				const color = status === 'solved' ? 'text-primary' : idleColor;
				return (
					<button
						key={question.question_id}
						onClick={() => setCurrentQuestion(question)}
						aria-current={selected ? 'true' : undefined}
						className={`lb-press relative flex h-10 flex-1 items-center justify-center rounded-md font-medium transition-colors duration-300 ${color} ${
							selected ? 'font-bold' : ''
						} ${status === 'attempted' ? 'underline underline-offset-4' : ''}`}
					>
						{index + 1}
					</button>
				);
			})}
		</div>
	);
}
