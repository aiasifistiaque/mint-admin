import mainApi from './mainApi';

/**
 * The Email checker page (backend controllers/tools/emailCheck): format,
 * A/AAAA and MX lookups for one address, each reported on its own.
 */

export type EmailCheckStatus = 'pass' | 'warn' | 'fail' | 'skip' | 'error';

export type EmailCheckItem = {
	key: 'format' | 'domain' | 'mx' | 'mailbox';
	label: string;
	status: EmailCheckStatus;
	detail: string;
	ms?: number;
	records?: any;
};

export type EmailCheckResult = {
	email: string;
	domain: string | null;
	verdict: 'valid' | 'risky' | 'invalid';
	summary: string;
	checks: EmailCheckItem[];
	checkedAt: string;
};

export const emailCheckApi = mainApi.injectEndpoints({
	endpoints: builder => ({
		checkEmailAddress: builder.mutation<EmailCheckResult, { email: string; deep?: boolean }>({
			query: body => ({ url: 'tools/email-check', method: 'POST', body }),
		}),
	}),
});

export const { useCheckEmailAddressMutation } = emailCheckApi;
