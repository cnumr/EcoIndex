import ky, { type Options as KyOptions, type AfterResponseHook } from 'ky';
import type { z } from 'zod';
import { api } from '../../config/api';
import { apiEcoindexSchema, type ApiEcoindex } from '../schemas/apiEcoindex';
import {
	bestPracticesAnalysisResponseSchema,
	type BestPracticesAnalysisResponse,
} from '../schemas/bestPracticesAnalysisResponse';
import { queueTaskApiSchema, type QueueTaskApi } from '../schemas/queueTaskApi';
import {
	requestsDetailResponseSchema,
	type RequestsDetailResponse,
} from '../schemas/requestsDetailResponse';
import { taskIdSchema } from '../schemas/taskId';

type FetchApiOptions = KyOptions & {
	abort?: boolean;
};

class ApiService {
	#controller: AbortController | null = null;

	async newAnalysisTaskByURL(url: string): Promise<string> {
		const options: FetchApiOptions = {
			method: 'post',
			json: {
				web_page: {
					width: api.browserWidth,
					height: api.browserHeight,
					url,
				},
				include_requests_detail: true,
				include_best_practices: true,
			},
		};

		return this.#fetchApi('tasks/ecoindexes/', options, taskIdSchema);
	}

	async fetchAnalysisTaskById(
		id: string,
		onProgress?: (task: QueueTaskApi) => void,
	): Promise<QueueTaskApi> {
		const afterResponse: AfterResponseHook = async ({ response }) => {
			if (response.status === 425 && typeof onProgress === 'function') {
				try {
					onProgress(queueTaskApiSchema.parse(await response.clone().json()));
				} catch {
					// Ignore unreadable intermediate payloads
				}
			}
			return response;
		};

		const options: FetchApiOptions = {
			method: 'get',
			retry: {
				limit: 300,
				statusCodes: [425],
				backoffLimit: 2000,
			},
			hooks: {
				afterResponse: [afterResponse],
			},
		};

		return this.#fetchApi('tasks/ecoindexes/' + id, options, queueTaskApiSchema);
	}

	fetchAnalysisScreenshotUrlById(id: string): string {
		return `${api.baseUrl}ecoindexes/${id}/screenshot`;
	}

	async fetchAnalysisById(id: string): Promise<ApiEcoindex> {
		return this.#fetchApi('ecoindexes/' + id, { method: 'get' }, apiEcoindexSchema);
	}

	async fetchAnalysisRequestsById(id: string): Promise<RequestsDetailResponse | null> {
		try {
			return await this.#fetchApi(
				'ecoindexes/' + id + '/requests',
				{
					method: 'get',
					abort: false,
				},
				requestsDetailResponseSchema,
			);
		} catch {
			return null;
		}
	}

	async fetchAnalysisBestPracticesById(
		id: string,
	): Promise<BestPracticesAnalysisResponse | null> {
		try {
			return await this.#fetchApi(
				'ecoindexes/' + id + '/best-practices',
				{
					method: 'get',
					abort: false,
				},
				bestPracticesAnalysisResponseSchema,
			);
		} catch {
			return null;
		}
	}

	async abortAnalysis(): Promise<boolean> {
		if (!this.#controller) {
			return false;
		}
		this.#controller.abort();
		return true;
	}

	async #fetchApi<S extends z.ZodType>(
		slug: string,
		options: FetchApiOptions,
		schema: S,
	): Promise<z.output<S>> {
		const { abort = true, ...kyOptions } = options;

		let signal: AbortSignal | undefined;
		if (abort) {
			void this.abortAnalysis();
			const controller = (this.#controller = new AbortController());
			signal = controller.signal;
		}

		const data: unknown = await ky(slug, {
			...kyOptions,
			prefix: api.baseUrl,
			timeout: false,
			...(signal ? { signal } : {}),
			headers: {
				'content-type': 'application/json',
			},
			redirect: 'follow',
		}).json();

		return schema.parse(data);
	}
}

const ApiServiceObj = new ApiService();
export default ApiServiceObj;
