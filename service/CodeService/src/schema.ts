import { z } from 'zod';

export const submitBodySchema = z.object({
	code: z.string().trim().min(1),
});

export const questionIdParamsSchema = z.object({
	questionId: z.coerce.number().int().min(-2147483648).max(2147483647),
});

const caseSchema = z.object({
	input: z.string(),
	expected: z.string(),
});

export const runBodySchema = z.object({
	code: z.string().trim().min(1),
	cases: z.array(caseSchema),
	questionId: z.coerce.number().int().min(-2147483648).max(2147483647),
});

export const randomProblemQuerySchema = z.object({
	difficulty: z.string().trim().min(1).default('Easy'),
	quantity: z.coerce.number().int().min(1).default(3),
});
