import cors from 'cors';
import express from 'express';
import { createGetJoinLobby, createHostLobby, createListLobbies, getHealth } from './service';
import type { GetJoinLobbyDeps, HostLobbyDeps, ListLobbiesDeps } from './service';
import type { NextFunction, ErrorRequestHandler } from 'express';

// origins and deps are read at service-creation time (see
// createLobbyService), not from the environment or a module-level registry,
// so a test can run several independently-configured instances at once.
export function createApp(origins: string[], deps: HostLobbyDeps & GetJoinLobbyDeps & ListLobbiesDeps) {
	const app = express();

	app.use(cors({ origin: origins, methods: ['GET', 'POST'], allowedHeaders: ['Authorization', 'Content-Type'] }));
	app.use(express.json());

	app.get('/health', getHealth);
	app.post('/lobby', createHostLobby(deps));
	app.get('/lobby/join/:code', createGetJoinLobby(deps));
	app.get('/lobbies', createListLobbies(deps));

	const errorHandler: ErrorRequestHandler = (err, _req, res, _next: NextFunction) => {
		res.status(err.status || 500).json( {
			message: err.message,
			errors: err.errors,
			status: err.status,
		});
		_next();
	};
	app.use(errorHandler);

	return app;
}
