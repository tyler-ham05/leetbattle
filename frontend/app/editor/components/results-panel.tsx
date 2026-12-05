'use client';
import { useEditor } from '../context';

// Only why a match submission was refused; the Submit result itself takes over
// the question pane (see SubmissionResult).
export default function ResultsPanel() {
	const { submitError } = useEditor();

	if (!submitError) {
		return null;
	}

	return <p role="alert" className="border-b border-line px-4 py-2 text-sm text-danger">{submitError}</p>;
}
