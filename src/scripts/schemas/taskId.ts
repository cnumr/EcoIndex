import { z } from 'zod';

/**
 * Response of POST /v1/tasks/ecoindexes/ (201): identifier of the created task.
 * API version: 3.19.0 (info.version in openapi.json).
 */
export const taskIdSchema = z.string().min(1);
