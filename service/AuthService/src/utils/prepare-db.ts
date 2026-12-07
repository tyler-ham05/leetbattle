import { pool } from '../db';

// US-7-T-4: brings an existing database up to date for draws, which came back
// after the remove-draws PR. AuthService runs it every time it starts
// (src/start.ts), so no database, the deployed one included, needs a manual
// step. It only adds what's missing: it never deletes a draw or resets a record
// (the remove-draws cleanup that did is gone), and once a database is up to
// date it changes nothing.
export async function prepareDatabase(): Promise<void> {
	// Draws are stored in their own column; existing accounts start at 0.
	await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS games_drawn INT NOT NULL DEFAULT 0');

	// Match history takes draws ('D') again. The check is rebuilt only while it
	// doesn't allow them, since rebuilding it locks and rescans the table.
	const { rows } = await pool.query<{ definition: string }>(
		'SELECT pg_get_constraintdef(oid) AS definition FROM pg_constraint WHERE conname = \'match_history_result_check\'',
	);
	if (!rows[0] || !rows[0].definition.includes('\'D\'')) {
		await pool.query('ALTER TABLE match_history DROP CONSTRAINT IF EXISTS match_history_result_check');
		await pool.query('ALTER TABLE match_history ADD CONSTRAINT match_history_result_check CHECK (result IN (\'W\', \'L\', \'D\'))');
	}
}
