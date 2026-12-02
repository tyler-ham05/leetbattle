'use client';
import { useState } from 'react';

// DEV ONLY: the demo controls, centred at the top of the screen. The own
// profile renders this only when NODE_ENV is "development". Win and Lose each
// record a real demo match (POST /dev/demo-match): a rated 1v1 against an
// opponent at your own rating, so your rating, record and chart change in the
// database and the Ladder matches you on the new rating. `onPlay` resolves
// false when AuthService refuses it, which it does unless DEV_TOOLS=true.
export default function DemoPanel({ onPlay }: { onPlay: (_won: boolean) => Promise<boolean> }) {
	const [refused, setRefused] = useState(false);
	const play = (won: boolean) => {
		void onPlay(won).then((saved) => setRefused(!saved));
	};
	return (
		<div role="group" aria-label="Demo" className="lb-pc-demo">
			<span>Demo</span>
			<button type="button" className="lb-pc-demo-win" onClick={() => play(true)}>Win</button>
			<button type="button" className="lb-pc-demo-lose" onClick={() => play(false)}>Lose</button>
			<span className="lb-pc-demo-note">Saved to your account (dev only)</span>
			{refused && (
				<span role="alert" className="lb-pc-demo-note">
					Couldn&apos;t save the demo match. Start AuthService with DEV_TOOLS=true in .env.
				</span>
			)}
		</div>
	);
}
