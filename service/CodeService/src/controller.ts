import { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import {
	importsForPrompt,
	parseCheckCases,
	runCases,
	unescapeNewlines,
	verdictForResult,
	verdictForResults,
} from './service';
import { questionIdParamsSchema, randomProblemQuerySchema, runBodySchema, submitBodySchema } from './schema';

class HttpError extends Error {
	status: number;

	constructor(status: number, message: string) {
		super(message);
		this.status = status;
	}
}

async function findProblem(questionId: number | string) {
	const result = await pool.query(
		'SELECT * FROM problems WHERE question_id = $1',
		[questionId],
	);
	if (result.rows.length === 0) {
		throw new HttpError(404, 'problem not found');
	}
	return result.rows[0];
}

export function getRoot(_req: Request, res: Response) {
	res.json({
		service: 'code-service',
		message: 'Hello from code-service',
	});
}

export async function getProblem(req: Request, res: Response, next: NextFunction) {
	const { questionId } = req.params;
	try {
		const problem = await findProblem(questionId);
		res.json(problem);
	} catch (err) {
		next(err);
	}
}

export async function getRandomProblem(req: Request, res: Response, next: NextFunction) {
	const query = randomProblemQuerySchema.safeParse(req.query);
	if (!query.success) {
		return next(new HttpError(400, 'difficulty and quantity must be valid'));
	}
	const { difficulty, quantity } = query.data;
	try {
		const result = await pool.query(
			'SELECT * FROM problems WHERE difficulty = $1 ORDER BY RANDOM() LIMIT $2',
			[difficulty, quantity],
		);

		if (result.rows.length === 0) {
			return next(new HttpError(404, 'problem not found'));
		}
		res.json(result.rows);
	} catch (err) {
		next(err);
	}
}

export async function runProblem(req: Request, res: Response, next: NextFunction) {
	try {
		const body = runBodySchema.safeParse(req.body);
		if (!body.success) {
			return next(new HttpError(400, 'code, cases, and questionId are required'));
		}
		const { code, cases, questionId } = body.data;

		const problem = await findProblem(questionId);
		const imports = importsForPrompt(problem.prompt);

		const results = await runCases(imports, code, problem.entry_point, cases, { runAll: true });
		res.json(
			results.map((r) => ({
				verdict: verdictForResult(r),
				expected: r.expected,
				response: r.error ?? r.actual,
				stdout: r.stdout,
				stderr: r.stderr,
			})),
		);
	} catch (err) {
		next(err);
	}
}

export async function submitProblem(req: Request, res: Response, next: NextFunction) {
	try {
		const body = submitBodySchema.safeParse(req.body);
		if (!body.success) {
			return next(new HttpError(400, 'code is required'));
		}
		const { code } = body.data;

		const params = questionIdParamsSchema.safeParse(req.params);
		if (!params.success) {
			return next(new HttpError(404, 'problem not found'));
		}
		const { questionId } = params.data;

		const problem = await findProblem(questionId);
		const imports = importsForPrompt(problem.prompt);
		const cases = parseCheckCases(unescapeNewlines(problem.test ?? ''));

		const results = await runCases(imports, code, problem.entry_point, cases);
		const passed = results.filter((r) => r.passed).length;
		const firstFailure = results.find((r) => !r.passed);
		const verdict = verdictForResults(results);

		res.json({
			verdict,
			passed,
			total: cases.length,
			case: firstFailure ? firstFailure.input : null,
			expected: firstFailure ? firstFailure.expected : null,
			response: firstFailure ? (firstFailure.error ?? firstFailure.actual) : null,
			// US-8-T-3: every case that ran (Submit stops at the first failure),
			// with what the player's code printed on it.
			cases: results.map((r) => ({ verdict: verdictForResult(r), stdout: r.stdout, stderr: r.stderr })),
		});
	} catch (err) {
		next(err);
	}
}
