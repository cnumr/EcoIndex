import { z } from 'zod';
import { resultSchema } from './result';

/**
 * QueueTaskError — error detail attached to a failed queue task.
 * API version: 3.19.0 (info.version in openapi.json).
 */
const queueTaskErrorSchema = z.object({
	detail: z.unknown().nullable().optional(),
	exception: z.string(),
	message: z.string(),
	status_code: z.number().int().nullable().optional(),
	url: z.string().min(1).nullable().optional(),
});

/**
 * QueueTaskResult — result payload of a queue task.
 * API version: 3.19.0 (info.version in openapi.json).
 */
const queueTaskResultSchema = z.object({
	status: z.string().nullable().optional(),
	detail: resultSchema.nullable().optional(),
	error: queueTaskErrorSchema.nullable().optional(),
});

/**
 * QueueTaskApi — queue task as returned by GET /v1/tasks/ecoindexes/{id} (200 and 425).
 * API version: 3.19.0 (info.version in openapi.json).
 */
export const queueTaskApiSchema = z.object({
	id: z.string(),
	status: z.string(),
	queue_position: z.number().int().nullable().optional(),
	tasks_in_progress: z.number().int().optional(),
	ecoindex_result: queueTaskResultSchema.nullable().optional(),
	task_error: z.unknown().nullable().optional(),
});

export type QueueTaskApi = z.infer<typeof queueTaskApiSchema>;
