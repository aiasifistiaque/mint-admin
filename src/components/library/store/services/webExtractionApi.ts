import mainApi, { routeTags } from './mainApi';
import { saveFile } from './bulkApi';
import { DocBlock, DocChunk } from './docExtractionApi';

/**
 * Web extraction (backend routes-admin/webExtraction.router, docs/web-extraction WX-03): a whole website read and
 * audited without AI. A worker reads it, so the page polls until it is done.
 */

export type WebOptions = { maxPages?: number; files?: boolean; robots?: boolean };
export type WebIssueLevel = 'bad' | 'warn' | 'info';
export type WebFact = { value: string; pages: number };
export type WebStats = {
	pages: number; broken: number; unreachable: number; refused: number; blocked: number; redirects: number; skipped: number; other: number;
	copies: number; files: number; filesFound: number; words: number; chars: number; tables: number; chunks: number; sharedBlocks: number;
	/** Average time to answer. */
	ms: number;
};
export type WebRun = {
	_id: string;
	url: string;
	origin: string;
	name: string;
	options: Required<WebOptions>;
	status: 'queued' | 'running' | 'done' | 'failed';
	stage: 'start' | 'pages' | 'files' | 'finish' | 'done';
	progress: { read: number; found: number; files: number; filesFound: number; current: string };
	stopping: boolean;
	slow: boolean;
	site: {
		https: boolean;
		robots: { found: boolean; delay: number; rules: number };
		sitemap: { found: string[]; pages: number; problems: string[]; capped: boolean; otherDomain?: string };
	} | null;
	stats: WebStats | null;
	issues: { code: string; pages: number; level: WebIssueLevel }[];
	facts: { title: string; description: string; emails: WebFact[]; phones: WebFact[]; social: WebFact[]; addresses: WebFact[]; hours: WebFact[]; languages: WebFact[] } | null;
	notes: string[];
	error: string;
	createdAt: string;
	finishedAt?: string;
	ms?: number;
};

export type WebOutcome = 'ok' | 'redirect' | 'broken' | 'refused' | 'unreachable' | 'blocked' | 'skipped' | 'other' | 'unreadable';
export type WebPageRow = {
	_id: string;
	kind: 'page' | 'file' | 'shared';
	url: string;
	title?: string;
	outcome: WebOutcome;
	reason?: string;
	status?: number;
	to?: string;
	ms?: number;
	words?: number;
	ownWords?: number;
	depth?: number | null;
	linkedFrom?: number;
	inSitemap?: boolean;
	issues?: string[];
	duplicateOf?: string;
	type?: string;
	bytes?: number;
};
export type WebPageFull = WebPageRow & {
	description?: string;
	h1?: string[];
	lang?: string;
	canonical?: string;
	blocks?: DocBlock[];
	/** Places in `blocks` that are text the site repeats. */
	shared?: number[];
	chunks?: DocChunk[];
	markdown: string;
	brokenLinks?: { url: string; text: string }[];
	linkedBy: { _id: string; url: string; title?: string }[];
	linksOut: number;
	external?: { url: string; text: string }[];
	images?: { src: string; alt: string }[];
	noAlt?: number;
	embeds?: string[];
	data?: { type: string; name?: string; pairs: { key: string; value: string }[]; faq?: { q: string; a: string }[] }[];
	warnings?: { code: string; message: string }[];
};

export type WebShow = 'pages' | 'files' | 'shared' | 'broken' | 'redirects' | 'unread' | 'copies';
export type WebPagesQuery = { id: string; version?: string; page: number; limit: number; show?: WebShow; issue?: string; sort?: string; q?: string };
export type WebExportFormat = 'md' | 'json' | 'csv';

const TAG = 'web-extraction';

export const webExtractionApi = mainApi.injectEndpoints({
	endpoints: builder => ({
		webExtractionInfo: builder.query<{ limits: { pages: number; maxPages: number; files: number; fileMb: number } }, void>({ query: () => `${TAG}/info` }),
		webExtractionRuns: builder.query<{ runs: WebRun[]; total: number; busy: number }, { page: number; limit: number; status?: string; q?: string }>({
			query: params => ({ url: TAG, params }),
			providesTags: () => routeTags(TAG),
		}),
		webExtractionRun: builder.query<WebRun, string>({
			query: id => `${TAG}/${id}`,
			providesTags: () => routeTags(TAG),
		}),
		/** `version` (when the reading finished) is only there so a new reading's pages are fetched afresh. */
		webExtractionPages: builder.query<{ pages: WebPageRow[]; total: number }, WebPagesQuery>({
			query: ({ id, version: _version, ...params }) => ({ url: `${TAG}/${id}/pages`, params }),
		}),
		webExtractionPage: builder.query<WebPageFull, { id: string; page: string }>({
			query: ({ id, page }) => `${TAG}/${id}/pages/${page}`,
			structuralSharing: false,
			keepUnusedDataFor: 30,
		}),
		webExtractionStart: builder.mutation<WebRun, { url: string } & WebOptions>({
			query: body => ({ url: TAG, method: 'POST', body }),
			invalidatesTags: () => routeTags(TAG),
		}),
		webExtractionStop: builder.mutation<WebRun, string>({
			query: id => ({ url: `${TAG}/${id}/stop`, method: 'POST' }),
			invalidatesTags: () => routeTags(TAG),
		}),
		webExtractionRerun: builder.mutation<WebRun, { id: string } & WebOptions>({
			query: ({ id, ...body }) => ({ url: `${TAG}/${id}/rerun`, method: 'POST', body }),
			invalidatesTags: () => routeTags(TAG),
		}),
		webExtractionDelete: builder.mutation<{ deleted: string }, string>({
			query: id => ({ url: `${TAG}/${id}`, method: 'DELETE' }),
			invalidatesTags: () => routeTags(TAG),
		}),
		/** Everything read, saved as it arrives (a Blob can't go in the store). */
		webExtractionExport: builder.mutation<{ name: string }, { id: string; name: string; format: WebExportFormat }>({
			query: ({ id, name, format }) => ({
				url: `${TAG}/${id}/export`,
				params: { format },
				responseHandler: async (response: Response) => {
					if (!response.ok) return response.json().catch(() => ({ message: 'The download didn’t work.' }));
					const file = `${name}.${format}`;
					saveFile({ blob: await response.blob(), name: file });
					return { name: file };
				},
			}),
		}),
	}),
});

export const {
	useWebExtractionInfoQuery,
	useWebExtractionRunsQuery,
	useWebExtractionRunQuery,
	useWebExtractionPagesQuery,
	useWebExtractionPageQuery,
	useWebExtractionStartMutation,
	useWebExtractionStopMutation,
	useWebExtractionRerunMutation,
	useWebExtractionDeleteMutation,
	useWebExtractionExportMutation,
} = webExtractionApi;
