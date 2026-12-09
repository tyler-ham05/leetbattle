// US-7-T-4: draws come back (docs/tasks/sprint-4/US-7-1-4.md).
// Draws are stored in their own games_drawn column, which AuthService adds when
// it starts on a database that doesn't have it yet, and match history accepts
// 'D' again. The draw cleanup from the remove-draws PR no longer runs: starting
// AuthService never deletes draws or resets a record.
//
// The profile
//  - A new player should have 0 draws in GET /me
// Preparing the database when AuthService starts (src/prepare-db.ts)
//  - On a database without games_drawn, it should add the column (criterion 20)
//  - Existing accounts should then show 0 draws (criterion 20)
//  - On a database whose result check doesn't allow 'D', it should allow it
//  - When the result check already allows 'D', it should leave it alone (no table lock)
//  - AuthService should prepare the database before it starts listening
//  - Starting AuthService should never delete a draw from match history (criterion 21)
//  - Starting AuthService should never reset a record, even one that doesn't add up (criterion 21)
//
// Run against a test database (see docs/service/services.md, "Running the
// AuthService tests safely"). Test files run one at a time, so changing the
// tables here doesn't affect the others.
import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { request } from './setup';
import { pool } from '../src/db';
import { prepareDatabase } from '../src/utils/prepare-db';
import { start } from '../src/utils/start';

interface Player { id: string; token: string }

async function signUp(): Promise<Player> {
	const res = await request.post('/signup').send({
		email: `draws-${randomUUID()}@example.com`,
		password: 'correct-horse-battery-staple',
		name: 'Draws',
	});
	return { id: res.body.user.id, token: res.body.token };
}

async function profileOf(player: Player) {
	const res = await request.get('/me').set('Authorization', `Bearer ${player.token}`);
	return res.body.user;
}

// A match_history entry written directly.
function historyRow(player: Player, result: string) {
	return pool.query(
		`INSERT INTO match_history (user_id, game_id, result, change, rating_after, team_size)
		 VALUES ($1, $2, $3, 0, 50, 1)`,
		[player.id, randomUUID(), result],
	);
}

async function hasDrawsColumn(): Promise<boolean> {
	const { rows } = await pool.query(
		'SELECT 1 FROM information_schema.columns WHERE table_name = \'users\' AND column_name = \'games_drawn\'',
	);
	return rows.length === 1;
}

const checkOid = async () => (await pool.query<{ oid: string }>(
	'SELECT oid FROM pg_constraint WHERE conname = \'match_history_result_check\'',
)).rows[0]?.oid;

// The result check the way the remove-draws PR left it: W and L only.
async function checkWithoutDraws() {
	await pool.query('ALTER TABLE match_history DROP CONSTRAINT IF EXISTS match_history_result_check');
	await pool.query('ALTER TABLE match_history ADD CONSTRAINT match_history_result_check CHECK (result IN (\'W\', \'L\'))');
}

describe('the profile shows draws', () => {
	it('starts a new player with 0 draws', async () => {
		expect((await profileOf(await signUp())).draws).toBe(0);
	});
});

describe('preparing the database when AuthService starts', () => {
	it('adds games_drawn to a database that doesn\'t have it', async () => {
		await pool.query('ALTER TABLE users DROP COLUMN IF EXISTS games_drawn');
		await prepareDatabase();

		expect(await hasDrawsColumn()).toBe(true);
	});

	it('shows 0 draws for an account from before games_drawn', async () => {
		const player = await signUp();
		await pool.query('ALTER TABLE users DROP COLUMN IF EXISTS games_drawn');
		await prepareDatabase();

		expect((await profileOf(player)).draws).toBe(0);
	});

	it('lets match history take draws again when its check doesn\'t allow them', async () => {
		const player = await signUp();
		await checkWithoutDraws();
		await prepareDatabase();

		await expect(historyRow(player, 'D')).resolves.toBeDefined();
	});

	it('leaves the result check alone when it already allows draws', async () => {
		await prepareDatabase();
		const before = await checkOid();
		await prepareDatabase();

		expect(await checkOid()).toBe(before);
	});

	it('prepares the database before AuthService starts listening', async () => {
		await pool.query('ALTER TABLE users DROP COLUMN IF EXISTS games_drawn');
		let columnWhenListening: boolean | undefined;
		await start(async () => {
			columnWhenListening = await hasDrawsColumn();
		});

		expect(columnWhenListening).toBe(true);
	});

	it('never deletes a draw from match history when AuthService starts', async () => {
		const player = await signUp();
		await prepareDatabase();
		await historyRow(player, 'D');
		await start(() => undefined);

		expect((await profileOf(player)).recentMatches.length).toBe(1);
	});

	it('never resets a record when AuthService starts, even one that doesn\'t add up', async () => {
		const player = await signUp();
		await pool.query('UPDATE users SET games_played = 10, games_won = 4, games_lost = 0 WHERE id = $1', [player.id]);
		await start(() => undefined);

		expect((await profileOf(player)).wins).toBe(4);
	});
});
