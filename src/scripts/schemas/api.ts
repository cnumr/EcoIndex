import { z } from 'zod';

/**
 * Zod schemas mirroring the EcoIndex API OpenAPI spec (openapi.json).
 * Only the response bodies of the endpoints consumed by ApiService are modeled.
 */

export const gradeSchema = z.enum(['A', 'B', 'C', 'D', 'E', 'F', 'G']);

// Accepts ISO 8601 datetimes with or without timezone (the API may emit both).
const dateTimeSchema = z.iso.datetime({ local: true, offset: true });

const pageDimensionsSchema = {
	width: z.number().int().min(100).max(3840).nullable().optional(),
	height: z.number().int().min(50).max(2160).nullable().optional(),
};

const ecoindexMetricsSchema = {
	grade: gradeSchema.nullable().optional(),
	score: z.number().min(0).max(100).nullable().optional(),
	ges: z.number().min(0).nullable().optional(),
	water: z.number().min(0).nullable().optional(),
	ecoindex_version: z.string().nullable().optional(),
};

/** Result — ecoindex computation attached to a queue task. */
export const resultSchema = z.object({
	...pageDimensionsSchema,
	url: z.string(),
	size: z.number().min(0),
	nodes: z.number().int().min(0),
	requests: z.number().int().min(0),
	...ecoindexMetricsSchema,
	date: dateTimeSchema.nullable().optional(),
	page_type: z.string().nullable().optional(),
});

/** ApiEcoindex — full analysis as returned by GET /{version}/ecoindexes/{id}. */
export const apiEcoindexSchema = resultSchema.extend({
	id: z.uuid().nullable().optional(),
	host: z.string(),
	version: z.number().int().optional(),
	initial_ranking: z.number().int().nullable(),
	initial_total_results: z.number().int().nullable(),
	source: z.string().nullable().optional(),
});

/** QueueTaskError — error detail attached to a failed queue task. */
export const queueTaskErrorSchema = z.object({
	detail: z.unknown().nullable().optional(),
	exception: z.string(),
	message: z.string(),
	status_code: z.number().int().nullable().optional(),
	url: z.string().min(1).nullable().optional(),
});

/** QueueTaskResult — result payload of a queue task. */
export const queueTaskResultSchema = z.object({
	status: z.string().nullable().optional(),
	detail: resultSchema.nullable().optional(),
	error: queueTaskErrorSchema.nullable().optional(),
});

/** QueueTaskApi — queue task as returned by GET /v1/tasks/ecoindexes/{id} (200 and 425). */
export const queueTaskApiSchema = z.object({
	id: z.string(),
	status: z.string(),
	queue_position: z.number().int().nullable().optional(),
	tasks_in_progress: z.number().int().optional(),
	ecoindex_result: queueTaskResultSchema.nullable().optional(),
	task_error: z.unknown().nullable().optional(),
});

/** Response of POST /v1/tasks/ecoindexes/ (201): identifier of the created task. */
export const taskIdSchema = z.string().min(1);

export const mimetypeMetricsSchema = z.object({
	total_count: z.number().int().optional(),
	total_size: z.number().optional(),
});

export const mimetypeAggregationSchema = z.object({
	audio: mimetypeMetricsSchema.optional(),
	css: mimetypeMetricsSchema.optional(),
	font: mimetypeMetricsSchema.optional(),
	html: mimetypeMetricsSchema.optional(),
	image: mimetypeMetricsSchema.optional(),
	javascript: mimetypeMetricsSchema.optional(),
	other: mimetypeMetricsSchema.optional(),
	video: mimetypeMetricsSchema.optional(),
});

export const domainMetricsSchema = z.object({
	total_count: z.number().int().optional(),
	total_size: z.number().optional(),
});

export const requestDetailSchema = z.object({
	id: z.uuid().nullable().optional(),
	category: z.string(),
	domain: z.string(),
	status: z.number().int(),
	url: z.string(),
	size: z.number(),
});

/** RequestsDetailResponse — GET /{version}/ecoindexes/{id}/requests (200). */
export const requestsDetailResponseSchema = z.object({
	by_category: mimetypeAggregationSchema.optional(),
	by_domain: z.record(z.string(), domainMetricsSchema).optional(),
	items: z.array(requestDetailSchema).optional(),
});

export const bestPracticeResultItemSchema = z.object({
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

/** BestPracticesAnalysisResponse — GET /{version}/ecoindexes/{id}/best-practices (200). */
export const bestPracticesAnalysisResponseSchema = z.object({
	results: z.array(bestPracticeResultItemSchema).optional(),
	ok_count: z.number().int().optional(),
	warn_count: z.number().int().optional(),
	fail_count: z.number().int().optional(),
});
