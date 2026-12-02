// The screen where each team votes one question off, shown on the game page
// while the game is banning (US-8-T-1). It only renders what it is given: the
// pool, its own team's votes on each question and the ban state all come from
// GameService's `game:state`, and `onVote` sends the vote to the server. Every
// count shown comes from that state, never from the pool's length or the
// number of players, so a later game mode can change the format server-side.
//
// Once the window closes the server resolves the vote and sends the bans back
// for a short reveal: each banned question is shown struck through, in the
// place it had in the pool, labelled with the team that banned it and never
// with who voted. Nothing is votable during the reveal.
'use client';

import { Fragment } from 'react';
import { useAuth } from '../../login/context';
import { teamsFor } from '../../_shared/teams';
import type { ShownTeam, TeamId } from '../../_shared/teams';
import type { BanState, BannedProblem, PoolProblem } from '../socket-context';
import { ChoiceScreen, QuestionCard, inWords } from './question-card';

function BanIcon() {
	return (
		<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
			<circle cx="8" cy="8" r="6" />
			<path d="M3.8 12.2l8.4-8.4" />
		</svg>
	);
}

interface BanScreenProps {
	// The questions still in the pool, each with the viewer's own team's votes.
	problems: PoolProblem[];
	bans: BanState;
	// The viewer's team, so a ban can be labelled "Your team" / "Rival team".
	myTeam?: TeamId | null;
	onVote: (_questionId: number) => void;
	// The game page shows "Ban a question" as its own heading, beside the clock.
	headless?: boolean;
}

// One card on the screen: a question still in the pool, or one a team banned.
type ShownQuestion =
	| { banned: null; problem: PoolProblem }
	| { banned: BannedProblem; problem: BannedProblem };

// The questions in the places they had before the bans: the pool as it stands,
// with each banned question put back at its own position. Inserting them in
// position order rebuilds the original list, so a card's place on the screen
// never moves when the bans land.
function questionsInPlace(problems: PoolProblem[], banned: BannedProblem[]): ShownQuestion[] {
	const shown: ShownQuestion[] = problems.map((problem) => ({ banned: null, problem }));
	for (const entry of [...banned].sort((one, two) => one.position - two.position)) {
		shown.splice(entry.position - 1, 0, { banned: entry, problem: entry });
	}
	return shown;
}

export default function BanScreen({ problems, bans, myTeam, onVote, headless = false }: BanScreenProps) {
	const { user } = useAuth();
	const teams = teamsFor(myTeam);
	const shownTeam = (team: TeamId): ShownTeam => teams.find((entry) => entry.id === team) ?? teams[0];

	const shown = questionsInPlace(problems, bans.banned);
	// The bans are in: the window has closed and this is the reveal, so no
	// question takes a vote any more.
	const revealing = bans.banned.length > 0;
	const myVote = problems.find((problem) => problem.votes.some((voter) => voter.userId === user?.id));

	return (
		<ChoiceScreen
			title={headless ? undefined : 'Ban a question'}
			intro={`Each team bans ${inWords(bans.perTeam)}. You play the ${inWords(bans.questionsInPlay)} left.`}
			progress={`${bans.votesCast} of ${bans.voters} votes in`}
			bars={{ total: bans.voters, filled: bans.votesCast }}
			quietStatus
			wide
			status={revealing
				? 'The votes are in. The match moves on in a moment.'
				: myVote
					? 'Your vote is in. You can move it until the window closes.'
					: 'Vote for the question you want banned.'}
		>
			{shown.map((entry, i) => {
				if (entry.banned) {
					const team = shownTeam(entry.banned.team);
					return (
						<QuestionCard
							key={entry.problem.questionId}
							position={i + 1}
							topics={entry.problem.topics}
							state="taken"
							strike
							footer={(
								<span className="flex items-center gap-2 text-[13px] font-semibold text-muted">
									<BanIcon />
									Banned by <span className={team.color}>{team.name}</span>
								</span>
							)}
						/>
					);
				}
				const { problem } = entry;
				const mine = problem.votes.some((voter) => voter.userId === user?.id);
				const teammates = problem.votes.filter((voter) => voter.userId !== user?.id);
				// Match screens: a real Ban button on each card, solid red once it's
				// the player's own vote, and a teammate's vote as "Grace voted".
				return (
					<QuestionCard
						key={problem.questionId}
						position={i + 1}
						topics={problem.topics}
						state="open"
						short
						tone={revealing ? undefined : mine ? 'chosen' : teammates.length > 0 ? 'marked' : undefined}
						footer={revealing ? (
							<span className="text-[13px] font-medium text-muted">Still in play</span>
						) : (
							<span className="flex flex-col gap-2.5">
								{teammates.length > 0 && (
									<span className="text-[13px] text-muted">
										{teammates.map((voter, at) => (
											<Fragment key={voter.userId}>
												{at > 0 && ', '}
												<span data-testid="voter" className="font-semibold">{voter.displayName}</span>
											</Fragment>
										))}
										{' voted'}
									</span>
								)}
								<button
									type="button"
									aria-label={mine ? `Your ban, question ${i + 1}` : `Ban question ${i + 1}`}
									aria-pressed={mine}
									onClick={() => onVote(problem.questionId)}
									className={`lb-press inline-flex h-11 w-full items-center justify-center rounded-lg border text-[15px] font-bold outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger ${mine ? 'border-danger bg-danger text-page' : 'border-danger/50 bg-danger/12 text-danger hover:bg-danger hover:text-page'}`}
								>
									{mine ? 'Your ban' : 'Ban'}
								</button>
							</span>
						)}
					/>
				);
			})}
		</ChoiceScreen>
	);
}
