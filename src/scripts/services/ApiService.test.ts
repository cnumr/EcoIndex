import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../../config/api';

const jsonMock = vi.fn();
const kyMock = vi.fn((_input?: unknown, _options?: unknown) => ({ json: jsonMock }));

vi.mock('ky', () => ({
	default: Object.assign((input: unknown, options?: unknown) => kyMock(input, options), {
		create: vi.fn(),
		extend: vi.fn(),
	}),
}));

describe('ApiService', () => {
	beforeEach(() => {
		vi.resetModules();
		jsonMock.mockReset();
		kyMock.mockReset();
		kyMock.mockImplementation(() => ({ json: jsonMock }));
	});

	it('creates an analysis task with browser viewport', async () => {
		jsonMock.mockResolvedValue('task-1');
		const { default: ApiService } = await import('./ApiService');

		await expect(ApiService.newAnalysisTaskByURL('https://example.com')).resolves.toBe(
			'task-1',
		);

		expect(kyMock).toHaveBeenCalledWith(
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
		jsonMock.mockResolvedValue(analysis);
		const { default: ApiService } = await import('./ApiService');

		await expect(ApiService.fetchAnalysisById('abc')).resolves.toEqual(analysis);
		expect(kyMock).toHaveBeenCalledWith(
			'ecoindexes/abc',
			expect.objectContaining({ method: 'get', prefix: api.baseUrl }),
		);
	});

	it('rejects an analysis payload that does not match the schema', async () => {
		jsonMock.mockResolvedValue({ id: 'not-a-uuid', url: 'https://example.com' });
		const { default: ApiService } = await import('./ApiService');

		await expect(ApiService.fetchAnalysisById('abc')).rejects.toThrow();
	});

	it('returns null when requests endpoint fails', async () => {
		jsonMock.mockRejectedValue(new Error('network'));
		const { default: ApiService } = await import('./ApiService');
		await expect(ApiService.fetchAnalysisRequestsById('abc')).resolves.toBeNull();
	});

	it('returns null when best-practices endpoint fails', async () => {
		jsonMock.mockRejectedValue(new Error('network'));
		const { default: ApiService } = await import('./ApiService');
		await expect(ApiService.fetchAnalysisBestPracticesById('abc')).resolves.toBeNull();
	});

	it('aborts only when a controller exists', async () => {
		const { default: ApiService } = await import('./ApiService');
		await expect(ApiService.abortAnalysis()).resolves.toBe(false);

		jsonMock.mockResolvedValue('task-1');
		await ApiService.newAnalysisTaskByURL('https://example.com');
		await expect(ApiService.abortAnalysis()).resolves.toBe(true);
	});
});
