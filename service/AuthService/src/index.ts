import app from './app';
import { start } from './utils/start';

const PORT = process.env.PORT ?? 4002;
const SERVICE_NAME = 'auth-service';

// The database is brought up to date (src/prepare-db.ts) before AuthService takes requests.
void start(() => {
	app.listen(PORT, () => {
		console.log(`[${SERVICE_NAME}] listening on port ${PORT}`);
	});
});
