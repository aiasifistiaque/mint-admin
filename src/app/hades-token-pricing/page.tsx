'use client';

import { FC, useEffect, useMemo, useState } from 'react';
import { Badge, Box, Button, Flex, Grid, IconButton, Input, Spinner, Switch, Table, Text } from '@chakra-ui/react';
import { Coins, Plus, Trash2 } from 'lucide-react';
import { HadesModelPrice, HadesTokenSettings, Layout, TokenRates, useGetHadesPricingQuery, useSaveHadesTokensMutation } from '@/components/library';
import { Dropdown, Panel } from '@/components/library/cl';
import { toaster } from '@/components/ui/toaster';
import { credits, DocLink, Labelled, Num, PageTitle, said, usd } from '../hades-ai/_components/shared';
import { chargeFactor, chat, KINDS, perMillion, split } from './_components/pricing';

/**
 * Hades → Token pricing (super admin, backend docs/hades-panel CREDITS.md): how a reply on Hades AI turns into
 * credits. The charge (VAT, overhead, gateway fee, markup, the credit's price) and each model's price per million
 * tokens, with the results worked out as they are typed. Edits stay on this page until Save; each save is a new
 * pricing version.
 */

const GUIDE = '/docs/hades-pricing';

const PROVIDERS = [
	{ value: 'anthropic', label: 'Anthropic' },
	{ value: 'openai', label: 'OpenAI' },
	{ value: 'gemini', label: 'Google Gemini' },
	{ value: 'runpod', label: 'RunPod' },
];

const ZERO: TokenRates = { input: 0, cacheWrite5m: 0, cacheWrite1h: 0, cacheRead: 0, output: 0 };

const pick = (d?: HadesTokenSettings): HadesTokenSettings => ({
	vatRate: d?.vatRate ?? 0.15,
	overheadRate: d?.overheadRate ?? 0.2,
	gatewayRate: d?.gatewayRate ?? 0.03,
	markup: d?.markup ?? 2.5,
	creditUsd: d?.creditUsd ?? 0.01,
	creditBdt: d?.creditBdt ?? 1.25,
	models: (d?.models || []).map(m => ({ ...m, long: m.long ? { ...ZERO, ...m.long } : undefined })),
});

const SPLIT_PARTS = [
	{ key: 'provider', label: 'AI provider', color: 'blue.solid' },
	{ key: 'vat', label: 'VAT', color: 'purple.solid' },
	{ key: 'overhead', label: 'Overhead', color: 'orange.solid' },
	{ key: 'gateway', label: 'Gateway', color: 'gray.solid' },
	{ key: 'profit', label: 'Profit', color: 'green.solid' },
] as const;

const SplitBar: FC<{ p: HadesTokenSettings }> = ({ p }) => {
	const s = split(p);
	return (
		<Box>
			<Flex
				h='10px'
				borderRadius='full'
				overflow='hidden'
				bg='bg.muted'>
				{SPLIT_PARTS.map(part => (
					<Box
						key={part.key}
						w={`${Math.max(0, s[part.key]) * 100}%`}
						bg={part.color}
					/>
				))}
			</Flex>
			<Flex
				gap={4}
				mt={2}
				wrap='wrap'>
				{SPLIT_PARTS.map(part => (
					<Flex
						key={part.key}
						align='center'
						gap={1.5}
						fontSize='xs'>
						<Box
							w='8px'
							h='8px'
							borderRadius='full'
							bg={part.color}
						/>
						<Text color='fg.muted'>{part.label}</Text>
						<Text
							fontWeight='600'
							color={part.key === 'profit' && s.profit < 0 ? 'red.fg' : undefined}>
							{usd(s[part.key] * p.creditUsd, 4)} · {Math.round(s[part.key] * 100)}%
						</Text>
					</Flex>
				))}
			</Flex>
		</Box>
	);
};

const RateGrid: FC<{ rates: TokenRates; p: HadesTokenSettings; onChange: (r: TokenRates) => void }> = ({ rates, p, onChange }) => (
	<Grid
		templateColumns={{ base: '1fr 1fr', md: 'repeat(5, 1fr)' }}
		gap={3}>
		{KINDS.map(k => (
			<Labelled
				key={k.key}
				label={k.label}
				hint={`${credits(perMillion(rates[k.key] || 0, p))} credits`}>
				<Num
					value={rates[k.key] || 0}
					onChange={n => onChange({ ...rates, [k.key]: n })}
					suffix='$'
					title={k.hint}
				/>
			</Labelled>
		))}
	</Grid>
);

const ModelCard: FC<{ row: HadesModelPrice; p: HadesTokenSettings; onChange: (r: HadesModelPrice) => void; onRemove: () => void }> = ({ row, p, onChange, onRemove }) => {
	const set = (patch: Partial<HadesModelPrice>) => onChange({ ...row, ...patch });
	const stepped = !!row.longAbove;
	return (
		<Box
			borderWidth='1px'
			borderColor='border.muted'
			borderRadius='md'
			p={4}>
			<Grid
				templateColumns={{ base: '1fr', md: '1.4fr 1fr 0.8fr auto' }}
				gap={3}
				alignItems='end'
				mb={4}>
				<Labelled label='Model name, exactly as the provider writes it'>
					<Input
						size='sm'
						fontFamily='mono'
						value={row.model}
						maxLength={120}
						onChange={e => set({ model: e.target.value.trim() })}
					/>
				</Labelled>
				<Labelled label='Shown as'>
					<Input
						size='sm'
						value={row.label}
						maxLength={80}
						onChange={e => set({ label: e.target.value })}
					/>
				</Labelled>
				<Labelled label='Provider'>
					<Dropdown
						size='sm'
						value={row.provider}
						onChange={v => set({ provider: v as HadesModelPrice['provider'] })}
						items={PROVIDERS}
					/>
				</Labelled>
				<IconButton
					aria-label='Remove this model'
					size='sm'
					variant='ghost'
					colorPalette='red'
					onClick={onRemove}>
					<Trash2 size={14} />
				</IconButton>
			</Grid>
			<Text
				fontSize='xs'
				color='fg.muted'
				mb={2}>
				US dollars per million tokens. Below each: the credits a million tokens cost the customer.
			</Text>
			<RateGrid
				rates={row}
				p={p}
				onChange={r => set(r)}
			/>
			<Flex
				mt={4}
				align='center'
				gap={3}
				wrap='wrap'>
				<Switch.Root
					size='sm'
					checked={stepped}
					onCheckedChange={d => set(d.checked ? { longAbove: 100_000, long: row.long || { ...ZERO } } : { longAbove: 0 })}>
					<Switch.HiddenInput />
					<Switch.Control />
					<Switch.Label fontSize='xs'>Costs more for long prompts</Switch.Label>
				</Switch.Root>
				{stepped && (
					<Box w='220px'>
						<Num
							aria-label='Long prompts start above'
							value={row.longAbove}
							onChange={n => set({ longAbove: Math.round(n) })}
							suffix='tokens'
						/>
					</Box>
				)}
			</Flex>
			{stepped && (
				<Box
					mt={3}
					pl={3}
					borderLeftWidth='2px'
					borderColor='orange.muted'>
					<Text
						fontSize='xs'
						color='fg.muted'
						mb={2}>
						A prompt over {row.longAbove.toLocaleString('en-US')} tokens (input, cache writes and cache reads together) is charged
						at these prices for the whole request.
					</Text>
					<RateGrid
						rates={row.long || ZERO}
						p={p}
						onChange={long => set({ long })}
					/>
				</Box>
			)}
		</Box>
	);
};

const Examples: FC<{ p: HadesTokenSettings; packCredits?: number }> = ({ p, packCredits }) => {
	const [knowledge, setKnowledge] = useState(20_000);
	const [history, setHistory] = useState(2_000);
	const [reply, setReply] = useState(300);
	const models = p.models.filter(m => m.model);
	return (
		<Flex
			direction='column'
			gap={4}>
			<Grid
				templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }}
				gap={3}>
				<Labelled
					label='Knowledge'
					hint='About 4 characters a token'>
					<Num
						value={knowledge}
						onChange={n => setKnowledge(Math.round(n))}
						suffix='tokens'
					/>
				</Labelled>
				<Labelled
					label='Chat so far + new message'
					hint='The part that isn’t cached'>
					<Num
						value={history}
						onChange={n => setHistory(Math.round(n))}
						suffix='tokens'
					/>
				</Labelled>
				<Labelled label='Reply'>
					<Num
						value={reply}
						onChange={n => setReply(Math.round(n))}
						suffix='tokens'
					/>
				</Labelled>
			</Grid>
			{models.length ? (
				<Box overflowX='auto'>
					<Table.Root size='sm'>
						<Table.Header>
							<Table.Row>
								<Table.ColumnHeader>Model</Table.ColumnHeader>
								<Table.ColumnHeader textAlign='end'>First message</Table.ColumnHeader>
								<Table.ColumnHeader textAlign='end'>Later messages</Table.ColumnHeader>
								<Table.ColumnHeader textAlign='end'>A 5-message chat</Table.ColumnHeader>
								{packCredits ? <Table.ColumnHeader textAlign='end'>Chats in {packCredits.toLocaleString('en-US')} credits</Table.ColumnHeader> : null}
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{models.map(m => {
								const c = chat(m, p, knowledge, history, reply);
								return (
									<Table.Row key={m.model}>
										<Table.Cell>
											{m.label || m.model}
											{c.long && (
												<Badge
													ml={2}
													size='sm'
													colorPalette='orange'>
													long-prompt price
												</Badge>
											)}
										</Table.Cell>
										<Table.Cell textAlign='end'>{credits(c.first)}</Table.Cell>
										<Table.Cell textAlign='end'>{credits(c.later)}</Table.Cell>
										<Table.Cell
											textAlign='end'
											fontWeight='600'>
											{credits(c.chat)} <Text as='span' color='fg.muted' fontWeight='400'>({usd(c.chat * p.creditUsd, 3)})</Text>
										</Table.Cell>
										{packCredits ? <Table.Cell textAlign='end'>{c.chat ? Math.floor(packCredits / c.chat).toLocaleString('en-US') : '—'}</Table.Cell> : null}
									</Table.Row>
								);
							})}
						</Table.Body>
					</Table.Root>
				</Box>
			) : (
				<Text
					fontSize='sm'
					color='fg.muted'>
					Add a model to see what a reply costs.
				</Text>
			)}
		</Flex>
	);
};

const HadesTokenPricingPage = () => {
	const { data, isLoading, error } = useGetHadesPricingQuery();
	const [save, saving] = useSaveHadesTokensMutation();
	const [draft, setDraft] = useState<HadesTokenSettings>(pick());

	useEffect(() => {
		if (data) setDraft(pick(data));
	}, [data]);

	const changed = useMemo(() => !!data && JSON.stringify(pick(data)) !== JSON.stringify(draft), [data, draft]);
	const set = (patch: Partial<HadesTokenSettings>) => setDraft(d => ({ ...d, ...patch }));
	const dollar = chargeFactor(draft) / (draft.creditUsd || 1);

	const onSave = async () => {
		const models = draft.models.map(m => (m.longAbove ? m : { ...m, longAbove: 0, long: undefined }));
		try {
			const out = await save({ ...draft, models }).unwrap();
			toaster.create({ type: 'success', title: `Saved as pricing version ${out.version}.` });
		} catch (err) {
			toaster.create({ type: 'error', title: said(err, 'That didn’t save. Try again.') });
		}
	};

	return (
		<Layout
			title='Token pricing'
			path='hades-token-pricing'>
			<Flex
				direction='column'
				gap={4}
				pt={{ base: 2, md: 4 }}
				pb={24}
				maxW='1040px'>
				<Box>
					<PageTitle
						icon={<Coins size={20} />}
						title='Token pricing'>
						How a reply on Hades AI turns into credits. Each reply is charged for the tokens it actually used, at the model’s
						price for each kind of token, then the charge below. Customers on their own key pay no credits.
					</PageTitle>
				</Box>

				{isLoading ? (
					<Spinner size='sm' />
				) : error || !data ? (
					<Text
						fontSize='sm'
						color='red.fg'>
						{said(error, 'These settings didn’t load. Reload the page.')}
					</Text>
				) : (
					<>
						<Text
							fontSize='xs'
							color='fg.muted'>
							{data.tokensUpdatedAt ? `Pricing version ${data.version}. Every reply keeps the version it was charged on.` : 'Not saved yet. These are the suggested numbers and Anthropic’s prices on 16 December 2026.'}
						</Text>

						<Panel
							title='The charge'
							subtitle='What one dollar of AI cost becomes for the customer.'
							actions={
								<DocLink
									guide={GUIDE}
									section='charge'
								/>
							}>
							<Flex
								direction='column'
								gap={5}>
								<Grid
									templateColumns={{ base: '1fr 1fr', md: 'repeat(3, 1fr)' }}
									gap={3}>
									<Labelled
										label='VAT on the AI bill'
										hint='What we pay on top of the provider’s bill'>
										<Num
											value={draft.vatRate}
											scale={100}
											onChange={vatRate => set({ vatRate })}
											suffix='%'
										/>
									</Labelled>
									<Labelled
										label='Overhead'
										hint='Servers, support, staff'>
										<Num
											value={draft.overheadRate}
											scale={100}
											onChange={overheadRate => set({ overheadRate })}
											suffix='%'
										/>
									</Labelled>
									<Labelled
										label='Payment gateway fee'
										hint='Taken from each pack sold'>
										<Num
											value={draft.gatewayRate}
											scale={100}
											onChange={gatewayRate => set({ gatewayRate })}
											suffix='%'
										/>
									</Labelled>
									<Labelled
										label='Markup'
										hint='1 = no profit'>
										<Num
											value={draft.markup}
											onChange={markup => set({ markup })}
											suffix='×'
										/>
									</Labelled>
									<Labelled label='One credit in dollars'>
										<Num
											value={draft.creditUsd}
											onChange={creditUsd => set({ creditUsd })}
											suffix='$'
										/>
									</Labelled>
									<Labelled label='One credit in taka'>
										<Num
											value={draft.creditBdt}
											onChange={creditBdt => set({ creditBdt })}
											suffix='৳'
										/>
									</Labelled>
								</Grid>
								<Box
									bg='bg.subtle'
									borderRadius='md'
									px={4}
									py={3}>
									<Text
										fontSize='xs'
										color='fg.muted'
										fontFamily='mono'>
										credits = AI cost × {(1 + draft.vatRate).toFixed(2)} × {(1 + draft.overheadRate).toFixed(2)} × {draft.markup} ÷{' '}
										{(1 - draft.gatewayRate).toFixed(2)} ÷ {usd(draft.creditUsd, 3)}
									</Text>
									<Text
										fontSize='sm'
										mt={1}>
										$1 of AI cost = <b>{credits(dollar)} credits</b> ({usd(dollar * draft.creditUsd)})
									</Text>
								</Box>
								<Box>
									<Text
										fontSize='xs'
										color='fg.muted'
										mb={2}>
										Where each credit’s {usd(draft.creditUsd, 3)} goes
									</Text>
									<SplitBar p={draft} />
								</Box>
							</Flex>
						</Panel>

						<Panel
							title='Model prices'
							subtitle='The provider’s own prices. Update them when the provider changes theirs. A model that isn’t here can’t be charged in credits.'
							actions={
								<Flex
									gap={3}
									align='center'>
									<DocLink
										guide={GUIDE}
										section='models'
									/>
									<Button
										size='xs'
										variant='outline'
										disabled={draft.models.length >= 60}
										onClick={() => set({ models: [...draft.models, { model: '', label: '', provider: 'anthropic', ...ZERO, longAbove: 0 }] })}>
										<Plus size={14} />
										Add a model
									</Button>
								</Flex>
							}>
							<Flex
								direction='column'
								gap={3}>
								{draft.models.map((m, i) => (
									<ModelCard
										key={i}
										row={m}
										p={draft}
										onChange={next => set({ models: draft.models.map((x, j) => (j === i ? next : x)) })}
										onRemove={() => set({ models: draft.models.filter((_, j) => j !== i) })}
									/>
								))}
							</Flex>
						</Panel>

						<Panel
							title='What a reply costs'
							subtitle='Change the sizes to match a customer. Nothing here is saved.'
							actions={
								<DocLink
									guide={GUIDE}
									section='examples'
								/>
							}>
							<Examples
								p={draft}
								packCredits={data.packs?.find(pk => pk.active)?.credits}
							/>
						</Panel>
					</>
				)}
			</Flex>

			{changed && (
				<Flex
					position='fixed'
					bottom={0}
					left={0}
					right={0}
					zIndex={20}
					justify='flex-end'
					gap={2}
					px={6}
					py={3}
					bg='bg.panel'
					borderTopWidth='1px'
					borderColor='border'>
					<Text
						fontSize='sm'
						color='fg.muted'
						alignSelf='center'
						mr='auto'>
						Unsaved changes. Saving makes a new pricing version.
					</Text>
					<Button
						variant='outline'
						onClick={() => data && setDraft(pick(data))}>
						Discard
					</Button>
					<Button
						loading={saving.isLoading}
						disabled={draft.models.some(m => !m.model)}
						onClick={onSave}>
						Save
					</Button>
				</Flex>
			)}
		</Layout>
	);
};

export default HadesTokenPricingPage;
