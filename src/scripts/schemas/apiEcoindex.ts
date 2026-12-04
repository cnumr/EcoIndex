import { z } from 'zod';
import { resultSchema } from './result';

/**
 * ApiEcoindex — full analysis as returned by GET /{version}/ecoindexes/{id}.
 * API version: 3.19.0 (info.version in openapi.json).
 */
export const apiEcoindexSchema = resultSchema.extend({
	id: z.uuid().nullable().optional(),
	host: z.string(),
	version: z.number().int().optional(),
	initial_ranking: z.number().int().nullable(),
	initial_total_results: z.number().int().nullable(),
	source: z.string().nullable().optional(),
});

export type ApiEcoindex = z.infer<typeof apiEcoindexSchema>;
