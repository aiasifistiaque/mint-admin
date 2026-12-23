import mainApi, { routeTags } from './mainApi';
import { saveFile } from './bulkApi';
import { DocBlock, DocChunk, DocKnowledgeEntry, DocKnowledgeKind } from './docExtractionApi';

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
	knowledge: WebKnowledge | null;
};

/** Writing the knowledge base from what's ticked: the last build, and what's in the knowledge base now. */
export type WebKnowledge = {
	status: 'queued' | 'running' | 'done' | 'failed';
	model: string;
	modelName: string;
	progress: { done: number; of: number };
	/** Pages this build writes, and pages it takes out. */
	writing: number;
	removing: number;
	counts: { article: number; qa: number; fact: number; check: number } | null;
	usd: number;
	notes: string[];
	error: string;
	finishedAt?: string;
};

/** Ticked: the whole page, some of its sections, or not. */
export type WebTick = 'all' | 'some' | '';
/** To be written, in the knowledge base, changed since it was written, to be taken out. */
export type WebPickState = 'new' | 'in' | 'changed' | 'out' | '';
export type WebItem = {
	_id: string;
	key: string;
	kind: 'page' | 'file' | 'shared';
	url: string;
	title: string;
	type?: string;
	words: number;
	tick: WebTick;
	state: WebPickState;
	/** No text without JavaScript; or some of it probably missing. */
	needsJs?: boolean;
	partial?: boolean;
	duplicateOf?: string;
};
export type WebFolder = { path: string; pages: number; able: number; ticked: number; words: number };
export type WebSummary = { pages: number; words: number; new: number; changed: number; out: number; in: number };
export type WebContents = {
	items: WebItem[];
	total: number;
	/** How many of everything listed can be ticked. */
	able: number;
	folders: WebFolder[];
	missing: { total: number; gone: number; pages: { key: string; url: string; title: string; state: 'gone' | 'unread' }[] };
	summary: WebSummary;
};
export type WebContentsQuery = { id: string; version?: string; page: number; limit: number; q?: string; folder?: string; state?: string };
export type WebOpened = WebItem & { entries: number; sections: { id: string; title: string; words: number; ticked: boolean; blocks: DocBlock[] }[] };
/** One page's sections, one page whole, or everything a list shows. */
export type WebPick = { page: string; sections: string[] } | { on: boolean; page?: string; q?: string; folder?: string; state?: string };
export type WebKnowledgePlan = {
	/** Pages to write, how many of them for the first time, to take out (and their entries), and left as they are. */
	write: number;
	isNew: number;
	out: number;
	outEntries: number;
	keep: number;
	chars: number;
	tooMuch: boolean;
	maxChars: number;
	hasKey: boolean;
	model: string;
	models: { value: string; label: string; usd: { low: number; high: number } }[];
};
export type WebKnowledgeEntry = DocKnowledgeEntry & { page: string; url: string; pageTitle: string };
export type WebChatReady = { hasKey: boolean; entries: number; model: string; models: { value: string; label: string }[]; ideas: string[] };
export type WebChatReply = {
	/** `not_found`: the knowledge base doesn't say. `chat`: a greeting, with nothing to look up. */
	kind: 'answer' | 'not_found' | 'chat';
	text: string;
	sources: { _id: string; kind: DocKnowledgeKind; title: string; content: string; page: string; url: string; pageTitle: string }[];
	/** Numbers, emails and links in the answer that the entries don't have. */
	check: string[];
	usd: number;
	looked: { entries: number; of: number };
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
/** What's ticked: apart from TAG, so a tick doesn't fetch the website again. */
const PICKS = 'web-extraction-picks';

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
		/** `version` changes when the website is read or its knowledge base is written. */
		webContents: builder.query<WebContents, WebContentsQuery>({
			query: ({ id, version: _version, ...params }) => ({ url: `${TAG}/${id}/contents`, params }),
			providesTags: () => routeTags(PICKS),
		}),
		webContent: builder.query<WebOpened, { id: string; version?: string; page: string }>({
			query: ({ id, page }) => `${TAG}/${id}/contents/${page}`,
			providesTags: () => routeTags(PICKS),
			keepUnusedDataFor: 30,
		}),
		webPick: builder.mutation<{ summary: WebSummary }, { id: string } & WebPick>({
			query: ({ id, ...body }) => ({ url: `${TAG}/${id}/picks`, method: 'PUT', body }),
			invalidatesTags: () => routeTags(PICKS),
		}),
		webKnowledgePlan: builder.query<WebKnowledgePlan, { id: string; again?: boolean }>({
			query: ({ id, again }) => `${TAG}/${id}/knowledge/plan${again ? '?again=1' : ''}`,
		}),
		webKnowledgeEntries: builder.query<
			{ entries: WebKnowledgeEntry[]; total: number },
			{ id: string; version?: string; page: number; limit: number; kind?: DocKnowledgeKind; check?: '1'; q?: string; of?: string }
		>({
			query: ({ id, version: _version, ...params }) => ({ url: `${TAG}/${id}/knowledge`, params }),
			providesTags: () => routeTags(TAG),
		}),
		webKnowledgeStart: builder.mutation<WebRun, { id: string; model: string; again?: boolean }>({
			query: ({ id, ...body }) => ({ url: `${TAG}/${id}/knowledge`, method: 'POST', body }),
			invalidatesTags: () => routeTags(TAG),
		}),
		webKnowledgeStop: builder.mutation<WebRun, string>({
			query: id => ({ url: `${TAG}/${id}/knowledge/stop`, method: 'POST' }),
			invalidatesTags: () => routeTags(TAG, PICKS),
		}),
		webKnowledgeChecked: builder.mutation<unknown, { id: string; entry: string }>({
			query: ({ id, entry }) => ({ url: `${TAG}/${id}/knowledge/${entry}`, method: 'PATCH', body: { checked: true } }),
			invalidatesTags: () => routeTags(TAG),
		}),
		webKnowledgeDelete: builder.mutation<unknown, { id: string; entry: string }>({
			query: ({ id, entry }) => ({ url: `${TAG}/${id}/knowledge/${entry}`, method: 'DELETE' }),
			invalidatesTags: () => routeTags(TAG),
		}),
		webChatReady: builder.query<WebChatReady, { id: string; version?: string }>({
			query: ({ id }) => `${TAG}/${id}/chat`,
			providesTags: () => routeTags(TAG),
		}),
		webChat: builder.mutation<WebChatReply, { id: string; model: string; messages: { role: 'user' | 'assistant'; text: string }[] }>({
			query: ({ id, ...body }) => ({ url: `${TAG}/${id}/chat`, method: 'POST', body }),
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
	useWebContentsQuery,
	useWebContentQuery,
	useWebPickMutation,
	useWebKnowledgePlanQuery,
	useWebKnowledgeEntriesQuery,
	useWebKnowledgeStartMutation,
	useWebKnowledgeStopMutation,
	useWebKnowledgeCheckedMutation,
	useWebKnowledgeDeleteMutation,
	useWebChatReadyQuery,
	useWebChatMutation,
	useWebExtractionStartMutation,
	useWebExtractionStopMutation,
	useWebExtractionRerunMutation,
	useWebExtractionDeleteMutation,
	useWebExtractionExportMutation,
} = webExtractionApi;
