import { isHTTPError, isKyError, SchemaValidationError } from 'ky';
import ApiService, { type ApiError } from './ApiService';
import { isValidHttpUrl } from '../helpers/urlUtils';
import EcoIndexDialog from '../components/EcoIndexDialog';
import ResultCacheService from './ResultCacheService';
import { redirectToResults } from '../helpers/routing';
import type { BestPracticesAnalysisResponse } from '../schemas/bestPracticesAnalysisResponse';
import type { RequestsDetailResponse } from '../schemas/requestsDetailResponse';
import type { AnalysisResult } from '../schemas/result';

/** Aborts surface as a DOMException named "AbortError" — there is no AbortError class. */
function isAbortError(e: unknown): e is DOMException {
	return e instanceof DOMException && e.name === 'AbortError';
}

/** Shape of the JSON error body returned by the API, pre-parsed in HTTPError.data. */
type ApiErrorData = {
	detail?: Record<string, unknown> & { latest_result?: AnalysisResult };
};

class AnalysisService {
	async launchAnalysisByURL(url: string, resultUrlPrefix: string): Promise<void> {
		const domainNameRegex =
			/^(?:\S+(?::\S*)?@)?(?:(?!(?:10|127)(?:\.\d{1,3}){3})(?!(?:169\.254|192\.168)(?:\.\d{1,3}){2})(?!172\.(?:1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2})(?:[1-9]\d?|1\d\d|2[01]\d|22[0-3])(?:\.(?:1?\d{1,2}|2[0-4]\d|25[0-5])){2}(?:\.(?:[1-9]\d?|1\d\d|2[0-4]\d|25[0-4]))|(?:(?:[a-z\u00a1-\uffff0-9]-*)*[a-z\u00a1-\uffff0-9]+)(?:\.(?:[a-z\u00a1-\uffff0-9]-*)*[a-z\u00a1-\uffff0-9]+)*(?:\.(?:[a-z\u00a1-\uffff]{2,}))\.?)(?::\d{2,5})?(?:[/?#]\S*)?$/;
		if (!url.match(/^(http|https):\/\//) && domainNameRegex.test(url)) {
			url = `https://${url}`;
		}

		if (!isValidHttpUrl(url)) {
			throw new Error('INVALID_URL');
		}

		EcoIndexDialog.openPendingAnalysis(url);

		void ApiService.newAnalysisTaskByURL(url).then(
			(taskId) => {
				void ApiService.fetchAnalysisTaskById(taskId, (task) => {
					EcoIndexDialog.updateQueueStatus(task);
				}).then(
					(taskResult) => {
						const ecoindex = taskResult.ecoindex_result;

						if (taskResult.status === 'SUCCESS' && ecoindex?.status === 'SUCCESS') {
							if (ecoindex.detail) {
								ResultCacheService.add(ecoindex.detail);
							}
							redirectToResults(taskId, resultUrlPrefix);
						}

						if (taskResult.status === 'SUCCESS' && ecoindex?.status === 'FAILURE') {
							const e = ecoindex.error;
							EcoIndexDialog.openErrorMessage(e?.status_code ?? undefined, e);
						}

						if (taskResult.status === 'FAILURE') {
							EcoIndexDialog.openErrorMessage(599, taskResult.task_error);
						}
					},
					(e: ApiError) => {
						this.#handleError(e, resultUrlPrefix);
					},
				);
			},
			(e: ApiError) => {
				this.#handleError(e, resultUrlPrefix);
			},
		);
	}

	fetchAnalysisScreenshotUrlById(id: string): string {
		return ApiService.fetchAnalysisScreenshotUrlById(id);
	}

	// Optional endpoints degrade gracefully in ApiService (warn + null on failure).
	fetchAnalysisRequestsById(id: string): Promise<RequestsDetailResponse | null> {
		return ApiService.fetchAnalysisRequestsById(id);
	}

	fetchAnalysisBestPracticesById(id: string): Promise<BestPracticesAnalysisResponse | null> {
		return ApiService.fetchAnalysisBestPracticesById(id);
	}

	async fetchAnalysisById(
		id: string,
		resultPagePrefix: string,
	): Promise<AnalysisResult | undefined> {
		let apiResult = ResultCacheService.get(id);
		if (apiResult) {
			return apiResult;
		}

		EcoIndexDialog.openAnalysisRetrieval();
		await ApiService.fetchAnalysisById(id).then(
			(result) => {
				apiResult = result;
				ResultCacheService.add(result);
				redirectToResults(result.id ?? id, resultPagePrefix);
				EcoIndexDialog.close();
			},
			(e: ApiError) => {
				this.#handleError(e, resultPagePrefix);
			},
		);
		return apiResult;
	}

	#handleError(e: ApiError, resultUrlPrefix?: string): void {
		if (e instanceof SchemaValidationError) {
			// Technical details stay in the console for developers; the dialog only
			// shows the localized generic message — raw issues are not user-facing.
			console.error('API response failed schema validation', e.issues);
			EcoIndexDialog.openErrorMessage(500);
			return;
		}

		if (isAbortError(e)) {
			// The user aborted the analysis on purpose: nothing to show.
			return;
		}

		// ky errors (HTTPError, NetworkError, TimeoutError, …) plus raw fetch TypeErrors
		if (!isKyError(e) && !(e instanceof TypeError)) {
			throw e;
		}

		if (isHTTPError<ApiErrorData>(e)) {
			// ky pre-parses the error body into `data` and consumes `response`'s body,
			// so response.json() must not be called here.
			const data = e.data;
			const detail = typeof data === 'object' && data !== null ? data.detail : undefined;
			const latestResult = detail?.latest_result;
			const latestResultId = latestResult?.id;

			if (e.response.status === 429 && latestResultId && resultUrlPrefix) {
				EcoIndexDialog.openQuotaExceeded(detail ?? {}, () => {
					ResultCacheService.add(latestResult);
					redirectToResults(latestResultId, resultUrlPrefix);
				});
				return;
			}

			EcoIndexDialog.openErrorMessage(e.response.status, detail);

			return;
		}

		EcoIndexDialog.openErrorMessage();
	}
}

const AnalysisServiceObj = new AnalysisService();
export default AnalysisServiceObj;
