import type { IncomingMessage, ServerResponse } from 'node:http';

export function getHealth(_req: IncomingMessage, res: ServerResponse): void {
	res.writeHead(200, { 'Content-Type': 'application/json' });
	res.end(JSON.stringify({ service: 'queue-service', status: 'ok' }));
}
