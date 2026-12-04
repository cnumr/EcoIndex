import type { z } from 'zod';
import {
	apiEcoindexSchema,
	bestPracticesAnalysisResponseSchema,
	queueTaskApiSchema,
	requestsDetailResponseSchema,
	resultSchema,
} from '../schemas/api';

/**
 * Validated API shapes (inferred from the Zod schemas in scripts/schemas/api.ts).
 * AnalysisResult is the client-side cache shape: the API Result payload plus its
 * identifier — not an API schema itself, only used on this side of the boundary.
 */

export type AnalysisResult = z.infer<typeof resultSchema> & { id?: string | null };

export type ApiEcoindex = z.infer<typeof apiEcoindexSchema>;

export type AnalysisTaskResult = z.infer<typeof queueTaskApiSchema>;

export type QueueTaskPayload = z.infer<typeof queueTaskApiSchema>;

export type RequestsDetailResponse = z.infer<typeof requestsDetailResponseSchema>;

export type BestPracticesAnalysisResponse = z.infer<typeof bestPracticesAnalysisResponseSchema>;
