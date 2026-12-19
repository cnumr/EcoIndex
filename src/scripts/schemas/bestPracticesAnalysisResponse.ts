import { z } from 'zod';

/**
 * BestPracticeResultItem — one RWEB best-practice rule evaluation.
 * API version: 3.19.0 (info.version in openapi.json).
 */
const bestPracticeResultItemSchema = z.object({
	id: z.uuid().nullable().optional(),
	rule_id: z.string(),
	rweb_id: z.string().nullable().optional(),
	category: z.string(),
	title: z.string(),
	description: z.string().optional(),
	url: z.string().nullable().optional(),
	status: z.string(),
	value: z.number(),
	threshold_warn: z.number().nullable().optional(),
	threshold_fail: z.number().nullable().optional(),
	message: z.string(),
	details: z.array(z.string()).optional(),
});

/**
 * BestPracticesAnalysisResponse — GET /{version}/ecoindexes/{id}/best-practices (200).
 * API version: 3.19.0 (info.version in openapi.json).
 */
export const bestPracticesAnalysisResponseSchema = z.object({
	results: z.array(bestPracticeResultItemSchema).optional(),
	ok_count: z.number().int().optional(),
	warn_count: z.number().int().optional(),
	fail_count: z.number().int().optional(),
});

export type BestPracticesAnalysisResponse = z.infer<typeof bestPracticesAnalysisResponseSchema>;
