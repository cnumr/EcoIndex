import { z } from 'zod';

/**
 * Grade — ecoindex grade of the page (from A to G).
 * API version: 3.19.0 (info.version in openapi.json).
 */
const gradeSchema = z.enum(['A', 'B', 'C', 'D', 'E', 'F', 'G']);

// Accepts ISO 8601 datetimes with or without timezone (the API may emit both).
const dateTimeSchema = z.iso.datetime({ local: true, offset: true });

/**
 * Result — ecoindex computation attached to a queue task.
 * API version: 3.19.0 (info.version in openapi.json).
 */
export const resultSchema = z.object({
	width: z.number().int().min(100).max(3840).nullable().optional(),
	height: z.number().int().min(50).max(2160).nullable().optional(),
	url: z.string(),
	size: z.number().min(0),
	nodes: z.number().int().min(0),
	requests: z.number().int().min(0),
	grade: gradeSchema.nullable().optional(),
	score: z.number().min(0).max(100).nullable().optional(),
	ges: z.number().min(0).nullable().optional(),
	water: z.number().min(0).nullable().optional(),
	ecoindex_version: z.string().nullable().optional(),
	date: dateTimeSchema.nullable().optional(),
	page_type: z.string().nullable().optional(),
});

type Result = z.infer<typeof resultSchema>;

/**
 * Client-side analysis result: the API Result payload plus its identifier.
 * Not an API schema — only used on this side of the boundary (e.g. result cache).
 */
export type AnalysisResult = Result & { id?: string | null };
