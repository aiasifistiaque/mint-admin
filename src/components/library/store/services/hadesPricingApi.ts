import mainApi from './mainApi';

/**
 * Hades pricing (backend routes-admin/hadesPricing.router, docs/hades-panel CREDITS.md): one document read by two
 * pages — Plans & fees and Token pricing.
 */

export type HadesPeriod = 'trial' | 'once' | 'month' | 'year';

export type HadesPlan = {
	slug: string;
	name: string;
	tagline: string;
	period: HadesPeriod;
	priceUsd: number;
	priceBdt: number;
	trialDays: number;
	agents: number;
	websites: number;
	seats: number;
	includedCredits: number;
	features: string[];
	active: boolean;
};

export type HadesPack = { credits: number; priceUsd: number; priceBdt: number; active: boolean };

export type TokenRates = { input: number; cacheWrite5m: number; cacheWrite1h: number; cacheRead: number; output: number };

export type HadesModelPrice = TokenRates & {
	model: string;
	label: string;
	provider: 'anthropic' | 'openai' | 'gemini' | 'runpod';
	longAbove: number;
	long?: TokenRates;
};

export type HadesTokenSettings = {
	vatRate: number;
	overheadRate: number;
	gatewayRate: number;
	markup: number;
	creditUsd: number;
	creditBdt: number;
	models: HadesModelPrice[];
};

export type HadesPlanSettings = { plans: HadesPlan[]; packs: HadesPack[]; creditExpiryMonths: number };

export type HadesPricing = HadesTokenSettings &
	HadesPlanSettings & { version: number; saved: boolean; plansUpdatedAt: string | null; tokensUpdatedAt: string | null };

export const hadesPricingApi = mainApi.injectEndpoints({
	endpoints: builder => ({
		getHadesPricing: builder.query<HadesPricing, void>({
			query: () => 'hades-pricing',
		}),
		saveHadesPlans: builder.mutation<HadesPricing, HadesPlanSettings>({
			query: body => ({ url: 'hades-pricing/plans', method: 'PUT', body }),
			onQueryStarted: async (_, { dispatch, queryFulfilled }) => {
				try {
					const { data } = await queryFulfilled;
					dispatch(hadesPricingApi.util.upsertQueryData('getHadesPricing', undefined, data));
				} catch {
					// the page shows the error
				}
			},
		}),
		saveHadesTokens: builder.mutation<HadesPricing, HadesTokenSettings>({
			query: body => ({ url: 'hades-pricing/tokens', method: 'PUT', body }),
			onQueryStarted: async (_, { dispatch, queryFulfilled }) => {
				try {
					const { data } = await queryFulfilled;
					dispatch(hadesPricingApi.util.upsertQueryData('getHadesPricing', undefined, data));
				} catch {
					// the page shows the error
				}
			},
		}),
	}),
});

export const { useGetHadesPricingQuery, useSaveHadesPlansMutation, useSaveHadesTokensMutation } = hadesPricingApi;
