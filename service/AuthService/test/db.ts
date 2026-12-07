import * as fs from 'fs';
import * as path from 'path';

import {pool, shutdown} from '../src/db';
import { prepareDatabase } from '../src/utils/prepare-db';

const run = async (file: string) => {
	const content = fs.readFileSync(file, 'utf8');
	const lines = content.split(/\r?\n/);
	let statement = '';
	for (let line of lines) {
		line = line.trim();
		if (!line.startsWith('--') && !line.startsWith('\\')) {
			statement += ' ' + line + '\n';
			if (line.endsWith(';')) {
				await pool.query(statement);
				statement = '';
			}
		}
	}
};

// Re-applies sql/schema.sql alone (no data.sql), the way an existing database
// is updated: it must be safe to run again over data that's already there.
const applySchema = async () => {
	await run(path.join(path.resolve(__dirname, '../sql'), 'schema.sql'));
};

const reset = async () => {
	const sqlDir = path.resolve(__dirname, '../sql');

	await run(path.join(sqlDir, 'schema.sql'));
	// What AuthService does when it starts (src/start.ts), so the tests run on a
	// database brought up to date the same way (US-7-T-4).
	await prepareDatabase();
	await run(path.join(sqlDir, 'data.sql'));
};

export { applySchema, reset, shutdown };
