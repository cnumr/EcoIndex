import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StandardSchemaV1 } from 'ky';
import { api } from '../../config/api';

const mocks = vi.hoisted(() => ({
	jsonMock: vi.fn(),
	kyMock: vi.fn(),
	responseBody: { current: undefined as unknown },
}));

vi.mock('ky', async (importOriginal) => {
	const actual = await importOriginal<typeof import('ky')>();
	return {
		...actual,
		default: Object.assign(
			(input: unknown, options?: unknown) => mocks.kyMock(input, options),
			{
				create: vi.fn(),
				extend: vi.fn(),
			},
		),
	};
});

describe('ApiService', () => {
	beforeEach(() => {
		vi.resetModules();
		vi.clearAllMocks();
		mocks.responseBody.current = undefined;
		mocks.kyMock.mockImplementation(() => ({ json: mocks.jsonMock }));
		// Emulates ky's .json(schema): validates the body against the schema and
		// throws SchemaValidationError on mismatch, like the real ky does.
		mocks.jsonMock.mockImplementation(async (schema?: StandardSchemaV1) => {
			const body = mocks.responseBody.current;
			if (schema === undefined) {
				return body;
			}
			const result = await schema['~standard'].validate(body);
			if (result.issues !== undefined) {
				const { SchemaValidationError } = await import('ky');
				throw new SchemaValidationError(result.issues);
			}
			return result.value;
		});
	});

	it('creates an analysis task with browser viewport', async () => {
		mocks.responseBody.current = 'task-1';
		const { default: ApiService } = await import('./ApiService');

		await expect(ApiService.newAnalysisTaskByURL('https://example.com')).resolves.toBe(
			'task-1',
		);

		expect(mocks.kyMock).toHaveBeenCalledWith(
			'tasks/ecoindexes/',
			expect.objectContaining({
				method: 'post',
				prefix: api.baseUrl,
				json: {
					web_page: {
						width: api.browserWidth,
						height: api.browserHeight,
						url: 'https://example.com',
					},
					include_requests_detail: true,
					include_best_practices: true,
				},
			}),
		);
	});

	it('builds screenshot URL', async () => {
		const { default: ApiService } = await import('./ApiService');
		expect(ApiService.fetchAnalysisScreenshotUrlById('abc')).toBe(
			`${api.baseUrl}ecoindexes/abc/screenshot`,
		);
	});

	it('fetches analysis by id', async () => {
		const analysis = {
			id: 'e9a4d5ea-b9c5-4440-a74a-cac229f7d672',
			url: 'https://example.com',
			size: 109,
			nodes: 204,
			requests: 5,
			host: 'example.com',
			initial_ranking: 1,
			initial_total_results: 1,
		};
		mocks.responseBody.current = analysis;
		const { apiEcoindexSchema } = await import('../schemas/apiEcoindex');
		const { default: ApiService } = await import('./ApiService');

		await expect(ApiService.fetchAnalysisById('abc')).resolves.toEqual(analysis);
		expect(mocks.kyMock).toHaveBeenCalledWith(
			'ecoindexes/abc',
			expect.objectContaining({ method: 'get', prefix: api.baseUrl }),
		);
		expect(mocks.jsonMock).toHaveBeenCalledWith(apiEcoindexSchema);
	});

	it('rejects an analysis payload that does not match the schema', async () => {
		// Missing required fields and an invalid uuid: real validation must reject it.
		mocks.responseBody.current = { id: 'not-a-uuid', url: 'https://example.com' };
		const { SchemaValidationError } = await import('ky');
		const { default: ApiService } = await import('./ApiService');

		await expect(ApiService.fetchAnalysisById('abc')).rejects.toThrow(SchemaValidationError);
	});

	it('returns null when requests endpoint fails', async () => {
		mocks.jsonMock.mockRejectedValueOnce(new Error('network'));
		const { default: ApiService } = await import('./ApiService');
		await expect(ApiService.fetchAnalysisRequestsById('abc')).resolves.toBeNull();
	});

	it('returns null when best-practices endpoint fails', async () => {
		mocks.jsonMock.mockRejectedValueOnce(new Error('network'));
		const { default: ApiService } = await import('./ApiService');
		await expect(ApiService.fetchAnalysisBestPracticesById('abc')).resolves.toBeNull();
	});

	it('aborts only when a controller exists', async () => {
		const { default: ApiService } = await import('./ApiService');
		expect(ApiService.abortAnalysis()).toBe(false);

		mocks.responseBody.current = 'task-1';
		await ApiService.newAnalysisTaskByURL('https://example.com');
		expect(ApiService.abortAnalysis()).toBe(true);
	});
});
