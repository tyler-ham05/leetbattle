import { describe, expect, it } from 'vitest';
import { request } from './setup';

 
describe('health check', () => {
	it('returns 200 on request', async () => {
		const res = await request
			.get('/');
		expect(res.status).toBe(200);
	});
});

describe('getRandomProblem Tests', () => {
	it('returns 200 on request', async () => {
		const res = await request
			.get('/problem');
		expect(res.status).toBe(200);
	});

	it('returns 400 when quantity is not a number', async () => {
		const res = await request
			.get('/problem')
			.query({ quantity: 'not-a-number' });
		expect(res.status).toBe(400);
	});
});

describe('getProblem Tests', () => {
	it('returns a 404 for an unknown questionId', async () => {
		const res = await request
			.get('/problem/999999999');
		expect(res.status).toBe(404);
		expect(res.body).toEqual({ message: 'problem not found', status: 404 });
	});
});