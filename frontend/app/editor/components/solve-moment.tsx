'use client';
import { useEffect, useState } from 'react';
import { prefersReducedMotion } from '../../_shared/motion';
import { KatanaScene, LOADER_MS } from '../../_shared/page-loader';
import { useEditor } from '../context';

// Practice's version of the match's "Solved first" moment: the home loader's
// katana slice as a pop-up over the editor the first time a question is
// solved. Not used in a match, where the score feed plays its own.
export default function SolveMoment() {
	const { solveMoment } = useEditor();
	const [hiddenId, setHiddenId] = useState(0);

	useEffect(() => {
		if (!solveMoment) return;
		const timer = setTimeout(() => setHiddenId(solveMoment.id), LOADER_MS.katana);
		return () => clearTimeout(timer);
	}, [solveMoment]);

	if (!solveMoment || solveMoment.id === hiddenId || prefersReducedMotion()) return null;

	return (
		<div key={solveMoment.id} data-testid="solve-moment" aria-hidden="true" className="lb-loader pointer-events-none fixed inset-0 z-50 flex items-center justify-center text-ink">
			<div className="lb-k-pop">
				<KatanaScene
					cover={false}
					word={(className) => (
						<span className="flex flex-col items-center gap-3">
							<span className={`${className} text-primary`}>Q{solveMoment.position}</span>
							<span className="font-mono text-[15px] font-semibold uppercase tracking-[0.2em] text-ink">Solved</span>
						</span>
					)}
				/>
			</div>
		</div>
	);
}
