import mainApi from './mainApi';

/**
 * The Hades AI screen (backend routes-admin/hadesAi.router): the Anthropic key and model that agents on "Hades AI"
 * answer with. The key is write-only: only its last four characters come back.
 */

export type HadesAiSettings = {
	model: string;
	models: { value: string; label: string }[];
	hasKey: boolean;
	apiKeyLast4: string;
	updatedAt: string | null;
};

export type HadesAiInput = { model?: string; apiKey?: string; clearKey?: boolean };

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
