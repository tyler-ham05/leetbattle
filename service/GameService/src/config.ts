export function warnIfNoInternalKey(
	env: Record<string, string | undefined> = process.env,
	warn: (_message: string) => void = console.warn,
): void {
	if (env.INTERNAL_API_KEY?.trim()) return;
	warn(
		'[game-service] WARNING: INTERNAL_API_KEY is not set. Match results will be refused by AuthService, '
		+ 'so ratings, records and match history will not be updated. Set the same long random value for '
		+ 'AuthService and GameService (see .env.example).',
	);
}
