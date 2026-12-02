import { prepareDatabase } from './prepare-db';

// Brings the database up to date (src/prepare-db.ts), then starts listening. A
// failure is logged and doesn't stop AuthService from starting.
export async function start(listen: () => void | Promise<void>): Promise<void> {
	try {
		await prepareDatabase();
	} catch (err) {
		console.error('[auth-service] could not prepare the database', err);
	}
	await listen();
}
