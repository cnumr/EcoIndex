import { z } from 'zod';

/**
 * MimetypeMetrics — aggregated request count/size for one mime category.
 * API version: 3.19.0 (info.version in openapi.json).
 */
const mimetypeMetricsSchema = z.object({
	total_count: z.number().int().optional(),
	total_size: z.number().optional(),
});

/**
 * DomainMetrics — aggregated request count/size for one domain.
 * API version: 3.19.0 (info.version in openapi.json).
 */
const domainMetricsSchema = z.object({
	total_count: z.number().int().optional(),
	total_size: z.number().optional(),
});

/**
 * MimetypeAggregation — request metrics aggregated by mime category.
 * API version: 3.19.0 (info.version in openapi.json).
 */
const mimetypeAggregationSchema = z.object({
	audio: mimetypeMetricsSchema.optional(),
	css: mimetypeMetricsSchema.optional(),
	font: mimetypeMetricsSchema.optional(),
	html: mimetypeMetricsSchema.optional(),
	image: mimetypeMetricsSchema.optional(),
	javascript: mimetypeMetricsSchema.optional(),
	other: mimetypeMetricsSchema.optional(),
	video: mimetypeMetricsSchema.optional(),
});

/**
 * RequestDetail — one request made by the analysed page.
 * API version: 3.19.0 (info.version in openapi.json).
 */
const requestDetailSchema = z.object({
	id: z.uuid().nullable().optional(),
	category: z.string(),
	domain: z.string(),
	status: z.number().int(),
	url: z.string(),
	size: z.number(),
});

/**
 * RequestsDetailResponse — GET /{version}/ecoindexes/{id}/requests (200).
 * API version: 3.19.0 (info.version in openapi.json).
 */
export const requestsDetailResponseSchema = z.object({
	by_category: mimetypeAggregationSchema.optional(),
	by_domain: z.record(z.string(), domainMetricsSchema).optional(),
	items: z.array(requestDetailSchema).optional(),
});

export type RequestsDetailResponse = z.infer<typeof requestsDetailResponseSchema>;
