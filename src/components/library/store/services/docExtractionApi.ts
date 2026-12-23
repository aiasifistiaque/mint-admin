import mainApi, { routeTags } from './mainApi';
import { saveFile } from './bulkApi';

/**
 * Document extraction (backend routes-admin/docExtraction.router, docs/doc-extraction DX-08): files are read without
 * AI, scans with OCR. Each upload is a run that a worker reads, so the page polls until it is done.
 */

export type DocBlock =
	| { type: 'heading'; level: 1 | 2 | 3 | 4; text: string; page?: number }
	| { type: 'paragraph'; text: string; page?: number; ocr?: boolean; confidence?: number }
	| { type: 'list'; ordered: boolean; items: string[]; page?: number }
	| DocTable
	| { type: 'kv'; pairs: { key: string; value: string }[]; page?: number }
	| { type: 'pagebreak'; page: number };

export type DocTable = { type: 'table'; header: string[]; rows: string[][]; caption?: string; page?: number; sheet?: string };
export type DocWarning = { code: string; message: string; page?: number; sheet?: string };
export type DocChunk = {
	id: string;
	heading: string[];
	text: string;
	chars: number;
	source: { page?: number; pages?: [number, number]; sheet?: string; rows?: [number, number] };
};
export type DocStats = { chars: number; words: number; blocks: number; tables: number; rows: number; ms: number; ocrPages: number; ocrMs: number };

export type DocResult = {
	engine: string;
	file: { name: string; type: string; bytes: number; sha256: string };
	meta: { title?: string; author?: string; created?: string; pages?: number; sheets?: string[]; language?: string };
	blocks: DocBlock[];
	markdown: string;
	text: string;
	chunks: DocChunk[];
	stats: DocStats;
	warnings: DocWarning[];
};

export type DocOcr = 'auto' | 'always' | 'off';
export type DocOptions = { ocr?: DocOcr; langs?: string };

export type DocKnowledgeKind = 'article' | 'qa' | 'fact';
/** How the AI-written knowledge of a run is going, and what was saved. */
export type DocKnowledge = {
	status: 'queued' | 'running' | 'done' | 'failed';
	model: string;
	modelName: string;
	progress: { done: number; of: number };
	/** There are entries to show, maybe from the build before this one. */
	saved: boolean;
	counts: { article: number; qa: number; fact: number; check: number } | null;
	usd: number;
	notes: string[];
	error: string;
	finishedAt?: string;
	/** The file was read again after this was built. */
	stale: boolean;
};
export type DocKnowledgeEntry = {
	_id: string;
	kind: DocKnowledgeKind;
	title: string;
	content: string;
	sources: ({ chunk: string; heading: string[] } & DocChunk['source'])[];
	/** Numbers, emails and links that aren't in the file's text. */
	check: string[];
};
export type DocKnowledgePlan = {
	hasKey: boolean;
	model: string;
	models: { value: string; label: string; usd: { low: number; high: number } }[];
	parts: number;
	chars: number;
	cut: boolean;
};

export type DocRun = {
	_id: string;
	name: string;
	type: string;
	bytes: number;
	status: 'queued' | 'running' | 'done' | 'failed';
	progress?: { done: number; of: number; stage: string };
	options?: DocOptions;
	stats: DocStats | null;
	warnings: DocWarning[];
	engine: string;
	error: string;
	createdAt: string;
	finishedAt?: string;
	ms?: number;
	hasPrevious: boolean;
	knowledge?: DocKnowledge | null;
	/** Read by an older engine than today's. */
	stale: boolean;
	diff?: DocDiff | null;
};

/** What a re-run changed. */
export type DocDiff = {
	engine: { before: string; after: string };
	type: { before: string; after: string };
	stats: { key: string; before: number; after: number; change: number }[];
	ms: { before?: number; after?: number };
	warnings: { added: string[]; removed: string[] };
};

export type DocInfo = {
	engine: string;
	limits: { mb: number; files: number; pages: number; sheets: number; rows: number };
	types: string[];
};

export type DocRunsQuery = { page: number; limit: number; type?: string; status?: string; warnings?: '1'; q?: string };
export type DocRuns = { runs: DocRun[]; total: number; page: number; limit: number; busy: number };

const TAG = 'doc-extraction';

export const docExtractionApi = mainApi.injectEndpoints({
	endpoints: builder => ({
		docExtractionInfo: builder.query<DocInfo, void>({ query: () => `${TAG}/info` }),
		docExtractionRuns: builder.query<DocRuns, DocRunsQuery>({
			query: params => ({ url: TAG, params }),
			providesTags: () => routeTags(TAG),
		}),
		docExtractionRun: builder.query<DocRun, string>({
			query: id => `${TAG}/${id}`,
			providesTags: () => routeTags(TAG),
		}),
		/** `version` (when the run finished) is only there so a re-run's result is fetched afresh. */
		docExtractionResult: builder.query<DocResult, { id: string; version?: string }>({
			query: ({ id }) => `${TAG}/${id}/result`,
			// A result can be many MB: don't compare it with the last one, or keep it once it's off the screen.
			structuralSharing: false,
			keepUnusedDataFor: 10,
		}),
		docExtractionUpload: builder.mutation<{ runs: DocRun[]; refused: { name: string; message: string }[] }, { files: File[] } & DocOptions>({
			query: ({ files, ocr, langs }) => {
				const body = new FormData();
				if (ocr) body.append('ocr', ocr);
				if (langs) body.append('langs', langs);
				files.forEach(f => body.append('files', f));
				return { url: TAG, method: 'POST', body };
			},
			invalidatesTags: () => routeTags(TAG),
		}),
		docExtractionRerun: builder.mutation<DocRun, { id: string } & DocOptions>({
			query: ({ id, ...body }) => ({ url: `${TAG}/${id}/rerun`, method: 'POST', body }),
			invalidatesTags: () => routeTags(TAG),
		}),
		docExtractionDelete: builder.mutation<{ deleted: string }, string>({
			query: id => ({ url: `${TAG}/${id}`, method: 'DELETE' }),
			invalidatesTags: () => routeTags(TAG),
		}),
		docKnowledgePlan: builder.query<DocKnowledgePlan, string>({ query: id => `${TAG}/${id}/knowledge/plan` }),
		/** `version` (when the build finished) is only there so a new build's entries are fetched afresh. */
		docKnowledgeEntries: builder.query<
			{ entries: DocKnowledgeEntry[]; total: number },
			{ id: string; version?: string; page: number; limit: number; kind?: DocKnowledgeKind; check?: '1'; q?: string }
		>({
			query: ({ id, version: _version, ...params }) => ({ url: `${TAG}/${id}/knowledge`, params }),
			providesTags: () => routeTags(TAG),
		}),
		docKnowledgeBuild: builder.mutation<DocRun, { id: string; model: string }>({
			query: ({ id, model }) => ({ url: `${TAG}/${id}/knowledge`, method: 'POST', body: { model } }),
			invalidatesTags: () => routeTags(TAG),
		}),
		docKnowledgeChecked: builder.mutation<unknown, { id: string; entry: string }>({
			query: ({ id, entry }) => ({ url: `${TAG}/${id}/knowledge/${entry}`, method: 'PATCH', body: { checked: true } }),
			invalidatesTags: () => routeTags(TAG),
		}),
		docKnowledgeDelete: builder.mutation<unknown, { id: string; entry: string }>({
			query: ({ id, entry }) => ({ url: `${TAG}/${id}/knowledge/${entry}`, method: 'DELETE' }),
			invalidatesTags: () => routeTags(TAG),
		}),
		/** The uploaded file again, saved as it arrives (a Blob can't go in the store). */
		docExtractionFile: builder.mutation<{ name: string }, { id: string; name: string }>({
			query: ({ id, name }) => ({
				url: `${TAG}/${id}/file`,
				responseHandler: async (response: Response) => {
					if (!response.ok) return response.json().catch(() => ({ message: 'The file couldn’t be downloaded.' }));
					saveFile({ blob: await response.blob(), name });
					return { name };
				},
			}),
		}),
	}),
});

export const {
	useDocExtractionInfoQuery,
	useDocExtractionRunsQuery,
	useDocExtractionRunQuery,
	useDocExtractionResultQuery,
	useDocExtractionUploadMutation,
	useDocExtractionRerunMutation,
	useDocExtractionDeleteMutation,
	useDocExtractionFileMutation,
	useDocKnowledgePlanQuery,
	useDocKnowledgeEntriesQuery,
	useDocKnowledgeBuildMutation,
	useDocKnowledgeCheckedMutation,
	useDocKnowledgeDeleteMutation,
} = docExtractionApi;
