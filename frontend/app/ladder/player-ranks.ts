// Match screens: the rank (league and rating) of every other player seated on
// the Ladder, from AuthService's GET /users/:id. Each player is looked up once;
// a failed look-up leaves them without a rank, so their seat shows the name only.
'use client';

import { useEffect, useRef, useState } from 'react';
import { AuthAPIService } from '../login/controller';

export interface PlayerRank {
	league: string;
	rating: number;
}

export function usePlayerRanks(userIds: string[]): Record<string, PlayerRank> {
	const [ranks, setRanks] = useState<Record<string, PlayerRank>>({});
	// Everyone already asked for, so a re-render never asks again.
	const asked = useRef(new Set<string>());
	const key = userIds.join(',');

	useEffect(() => {
		for (const id of key ? key.split(',') : []) {
			if (asked.current.has(id)) continue;
			asked.current.add(id);
			new AuthAPIService().getUser(id)
				.then((profile) => {
					if (profile?.league && typeof profile.rating === 'number') {
						setRanks((current) => ({ ...current, [id]: { league: profile.league as string, rating: profile.rating as number } }));
					}
				})
				.catch(() => undefined);
		}
	}, [key]);

	return ranks;
}
