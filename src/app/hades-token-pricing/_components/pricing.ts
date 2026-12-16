import type { HadesModelPrice, HadesTokenSettings, TokenRates } from '@/components/library';

/**
 * The backend's formula (library/functions/hadesPricing.function.ts `creditsFor`), here so the page can show its
 * numbers while the super admin types. Change both together.
 *
 *   credits = provider cost × (1 + VAT) × (1 + overhead) × markup ÷ (1 − gateway fee) ÷ the credit's price
 */

export const KINDS: { key: keyof TokenRates; label: string; hint: string }[] = [
	{ key: 'input', label: 'Input', hint: 'The new part of each message' },
	{ key: 'cacheWrite5m', label: 'Cache write (5 min)', hint: 'Knowledge, the first time in 5 minutes' },
	{ key: 'cacheWrite1h', label: 'Cache write (1 hour)', hint: 'Knowledge, kept for an hour' },
	{ key: 'cacheRead', label: 'Cache read', hint: 'Knowledge, every later message' },
	{ key: 'output', label: 'Output', hint: 'The reply' },
];

export const chargeFactor = (p: Pick<HadesTokenSettings, 'vatRate' | 'overheadRate' | 'gatewayRate' | 'markup'>) =>
	((1 + p.vatRate) * (1 + p.overheadRate) * p.markup) / (1 - p.gatewayRate);

/** Credits for one million tokens of one kind. */
export const perMillion = (usdPerM: number, p: HadesTokenSettings) => (usdPerM * chargeFactor(p)) / (p.creditUsd || 1);

export type Usage = Partial<TokenRates>;

export const creditsFor = (usage: Usage, row: HadesModelPrice, p: HadesTokenSettings) => {
	const prompt = (usage.input || 0) + (usage.cacheWrite5m || 0) + (usage.cacheWrite1h || 0) + (usage.cacheRead || 0);
	const long = !!row.longAbove && prompt > row.longAbove && !!row.long;
	const rates: TokenRates = long ? (row.long as TokenRates) : row;
	const apiCostUsd = KINDS.reduce((sum, k) => sum + ((usage[k.key] || 0) * (rates[k.key] || 0)) / 1e6, 0);
	return { apiCostUsd, credits: (apiCostUsd * chargeFactor(p)) / (p.creditUsd || 1), long };
};

/**
 * Where each credit's price goes: the provider, VAT on its bill, our overhead, the payment gateway, and what is left.
 * Shares of the credit's price, adding up to 1.
 */
export const split = (p: HadesTokenSettings) => {
	const f = chargeFactor(p);
	const provider = 1 / f;
	const vat = provider * p.vatRate;
	const overhead = (provider + vat) * p.overheadRate;
	const gateway = p.gatewayRate;
	return { provider, vat, overhead, gateway, profit: 1 - provider - vat - overhead - gateway };
};

/** A chat on one model: the first message writes the knowledge to the cache, later ones read it. */
export const chat = (row: HadesModelPrice, p: HadesTokenSettings, knowledge: number, history: number, reply: number, replies = 5) => {
	const first = creditsFor({ cacheWrite5m: knowledge, input: history, output: reply }, row, p);
	const later = creditsFor({ cacheRead: knowledge, input: history, output: reply }, row, p);
	return { first: first.credits, later: later.credits, chat: first.credits + later.credits * Math.max(0, replies - 1), long: first.long || later.long };
};
