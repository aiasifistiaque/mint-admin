import mainApi from './mainApi';

/**
 * Hades → Payments (backend routes-admin/hadesPayments.router): the gateway Hades customers pay with, whether it is on
 * its sandbox or its live account, and each account's key. Keys are write-only: only their last four characters come
 * back. Saving a key connects it: the webhook and the rest are set up at the gateway.
 */

export type HadesGateway = 'polar' | 'paddle';
export type HadesPayMode = 'sandbox' | 'live';

export type HadesPayAccount = {
	hasKey: boolean;
	apiKeyLast4: string;
	hasWebhook: boolean;
	hasClientToken: boolean;
	accountName: string;
	/** What's missing at the gateway, in words. */
	problems: string[];
	checkedAt: string | null;
	/** Whether it can take a payment. */
	ready: boolean;
	webhookUrl: string;
};

export type HadesPaymentSettings = {
	gateway: HadesGateway | 'none';
	/** Whether customers can pay now. */
	selling: boolean;
	gateways: Record<HadesGateway, { mode: HadesPayMode; sandbox: HadesPayAccount; live: HadesPayAccount; needs: string[] }>;
	updatedAt: string | null;
};

export type HadesPurchaseRow = {
	ref: string;
	kind: 'pack' | 'plan';
	name: string;
	amountUsd: number;
	gateway: HadesGateway;
	mode: HadesPayMode;
	status: 'pending' | 'paid' | 'failed' | 'refunded';
	/** How many times it was paid: more than one for a subscription. */
	payments: number;
	createdAt: string;
	paidAt: string | null;
	organization: string;
	email: string;
	error: string;
};

type At = { gateway: HadesGateway; mode: HadesPayMode };

/** Every save answers with the whole page's settings. */
const keep = async (_: any, { dispatch, queryFulfilled }: any) => {
	try {
		const { data } = await queryFulfilled;
		dispatch(hadesPaymentsApi.util.upsertQueryData('getHadesPayments', undefined, data));
	} catch {
		// the page shows the error
	}
};

export const hadesPaymentsApi = mainApi.injectEndpoints({
	endpoints: builder => ({
		getHadesPayments: builder.query<HadesPaymentSettings, void>({
			query: () => 'hades-payments',
		}),
		chooseHadesGateway: builder.mutation<HadesPaymentSettings, { gateway?: HadesGateway | 'none'; polar?: { mode: HadesPayMode }; paddle?: { mode: HadesPayMode } }>({
			query: body => ({ url: 'hades-payments', method: 'PUT', body }),
			onQueryStarted: keep,
		}),
		connectHadesGateway: builder.mutation<HadesPaymentSettings, At & { apiKey?: string; webhookSecret?: string; clientToken?: string }>({
			query: ({ gateway, mode, ...body }) => ({ url: `hades-payments/${gateway}/${mode}`, method: 'PUT', body }),
			onQueryStarted: keep,
		}),
		forgetHadesGateway: builder.mutation<HadesPaymentSettings, At>({
			query: ({ gateway, mode }) => ({ url: `hades-payments/${gateway}/${mode}`, method: 'DELETE' }),
			onQueryStarted: keep,
		}),
		getHadesPurchases: builder.query<{ purchases: HadesPurchaseRow[] }, void>({
			query: () => 'hades-payments/purchases',
			keepUnusedDataFor: 0,
		}),
	}),
});

export const {
	useGetHadesPaymentsQuery,
	useChooseHadesGatewayMutation,
	useConnectHadesGatewayMutation,
	useForgetHadesGatewayMutation,
	useGetHadesPurchasesQuery,
} = hadesPaymentsApi;
