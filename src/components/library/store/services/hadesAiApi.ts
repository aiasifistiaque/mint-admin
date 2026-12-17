import mainApi from './mainApi';

/**
 * The Hades AI screen (backend routes-admin/hadesAi.router): which AI agents on "Hades AI" answer with (Anthropic,
 * OpenAI, Gemini or the RunPod model), and Thinkcrypt's key and model for each. Keys are write-only: only their last
 * four characters come back.
 */

export type HadesAiName = 'anthropic' | 'openai' | 'gemini' | 'runpod';
export type HadesKeyedAi = Exclude<HadesAiName, 'runpod'>;

export type HadesAiSettings = {
	/** The AI the super admin chose. */
	provider: HadesAiName;
	/** What answers now: the chosen AI, or the RunPod model while it has no key. */
	answering: HadesAiName;
	ais: Record<HadesKeyedAi, { model: string; hasKey: boolean; apiKeyLast4: string }>;
	/** The most replies one agent on Hades AI gives a day (absent until the backend with it is deployed). */
	dailyCap?: number;
	/** Models to pick from, by AI; the others are typed. */
	models: Partial<Record<HadesKeyedAi, { value: string; label: string }[]>>;
	updatedAt: string | null;
};

export type HadesAiInput = { provider?: HadesAiName; ai?: HadesKeyedAi; model?: string; apiKey?: string; clearKey?: boolean; dailyCap?: number };

export const hadesAiApi = mainApi.injectEndpoints({
	endpoints: builder => ({
		getHadesAi: builder.query<HadesAiSettings, void>({
			query: () => 'hades-ai',
		}),
		saveHadesAi: builder.mutation<HadesAiSettings, HadesAiInput>({
			query: body => ({ url: 'hades-ai', method: 'PUT', body }),
			onQueryStarted: async (_, { dispatch, queryFulfilled }) => {
				try {
					const { data } = await queryFulfilled;
					dispatch(hadesAiApi.util.upsertQueryData('getHadesAi', undefined, data));
				} catch {
					// the page shows the error
				}
			},
		}),
		testHadesAi: builder.mutation<{ ok: boolean; model: string; ms: number }, HadesAiInput>({
			query: body => ({ url: 'hades-ai/test', method: 'POST', body }),
		}),
	}),
});

export const { useGetHadesAiQuery, useSaveHadesAiMutation, useTestHadesAiMutation } = hadesAiApi;
