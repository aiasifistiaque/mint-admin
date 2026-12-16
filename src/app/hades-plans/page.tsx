'use client';

import { FC, useEffect, useMemo, useState } from 'react';
import { Badge, Box, Button, Flex, Grid, IconButton, Input, Spinner, Switch, Text, Textarea } from '@chakra-ui/react';
import { BadgeDollarSign, Plus, Trash2 } from 'lucide-react';
import { HadesPack, HadesPlan, HadesPlanSettings, Layout, useGetHadesPricingQuery, useSaveHadesPlansMutation } from '@/components/library';
import { Dropdown, Panel } from '@/components/library/cl';
import { toaster } from '@/components/ui/toaster';
import { DocLink, Labelled, Num, PageTitle, said, taka, usd } from '../hades-ai/_components/shared';

/**
 * Hades → Plans & fees (super admin, backend docs/hades-panel CREDITS.md): the plans that set the basic fee, the
 * credit packs customers buy, and how long bought credits last. Edits stay on this page until Save.
 */

const GUIDE = '/docs/hades-pricing';

const PERIODS = [
	{ value: 'trial', label: 'Free trial' },
	{ value: 'once', label: 'One payment (lifetime)' },
	{ value: 'month', label: 'Every month' },
	{ value: 'year', label: 'Every year' },
];

const PER: Record<string, string> = { trial: '', once: ' once', month: ' a month', year: ' a year' };

const newPlan = (n: number): HadesPlan => ({
	slug: `plan-${n}`,
	name: 'New plan',
	tagline: '',
	period: 'month',
	priceUsd: 0,
	priceBdt: 0,
	trialDays: 0,
	agents: 1,
	websites: 1,
	seats: 2,
	includedCredits: 0,
	features: [],
	active: true,
});

const pick = (d?: HadesPlanSettings): HadesPlanSettings => ({
	plans: d?.plans || [],
	packs: d?.packs || [],
	creditExpiryMonths: d?.creditExpiryMonths ?? 12,
});

const On: FC<{ checked: boolean; onChange: (v: boolean) => void; label: string }> = ({ checked, onChange, label }) => (
	<Switch.Root
		size='sm'
		checked={checked}
		onCheckedChange={d => onChange(!!d.checked)}>
		<Switch.HiddenInput />
		<Switch.Control />
		<Switch.Label
			fontSize='xs'
			color='fg.muted'>
			{label}
		</Switch.Label>
	</Switch.Root>
);

const PlanCard: FC<{ plan: HadesPlan; creditUsd: number; onChange: (p: HadesPlan) => void; onRemove: () => void }> = ({ plan, creditUsd, onChange, onRemove }) => {
	const set = (patch: Partial<HadesPlan>) => onChange({ ...plan, ...patch });
	const trial = plan.period === 'trial';
	return (
		<Box
			borderWidth='1px'
			borderColor='border.muted'
			borderRadius='md'
			p={4}
			opacity={plan.active ? 1 : 0.65}>
			<Flex
				align='center'
				gap={2}
				mb={3}
				wrap='wrap'>
				<Text
					fontWeight='600'
					fontSize='sm'>
					{plan.name || 'Untitled plan'}
				</Text>
				<Badge
					size='sm'
					variant='subtle'>
					{trial ? `Free for ${plan.trialDays || 0} days` : `${usd(plan.priceUsd, 0)}${PER[plan.period]}`}
				</Badge>
				{!plan.active && (
					<Badge
						size='sm'
						colorPalette='gray'>
						Hidden
					</Badge>
				)}
				<Box flex={1} />
				<On
					checked={plan.active}
					onChange={active => set({ active })}
					label='Offered'
				/>
				<IconButton
					aria-label='Remove this plan'
					size='xs'
					variant='ghost'
					colorPalette='red'
					onClick={onRemove}>
					<Trash2 size={14} />
				</IconButton>
			</Flex>
			<Grid
				templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }}
				gap={3}>
				<Labelled label='Name'>
					<Input
						size='sm'
						value={plan.name}
						maxLength={80}
						onChange={e => set({ name: e.target.value })}
					/>
				</Labelled>
				<Labelled
					label='Short name'
					hint='In links: /start?plan=…'>
					<Input
						size='sm'
						fontFamily='mono'
						value={plan.slug}
						maxLength={60}
						onChange={e => set({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })}
					/>
				</Labelled>
				<Labelled label='Billing'>
					<Dropdown
						size='sm'
						value={plan.period}
						onChange={v => set({ period: v as HadesPlan['period'], ...(v === 'trial' && { priceUsd: 0, priceBdt: 0, trialDays: plan.trialDays || 7 }) })}
						items={PERIODS}
					/>
				</Labelled>
				<Box gridColumn={{ md: 'span 3' }}>
					<Labelled label='Tagline'>
						<Input
							size='sm'
							value={plan.tagline}
							maxLength={160}
							onChange={e => set({ tagline: e.target.value })}
						/>
					</Labelled>
				</Box>
				{trial ? (
					<Labelled label='Trial length'>
						<Num
							value={plan.trialDays}
							onChange={n => set({ trialDays: Math.round(n) })}
							suffix='days'
						/>
					</Labelled>
				) : (
					<>
						<Labelled label='Basic fee in dollars'>
							<Num
								value={plan.priceUsd}
								onChange={priceUsd => set({ priceUsd })}
								suffix='$'
							/>
						</Labelled>
						<Labelled
							label='Basic fee in taka'
							hint='0 = not sold in taka'>
							<Num
								value={plan.priceBdt}
								onChange={priceBdt => set({ priceBdt })}
								suffix='৳'
							/>
						</Labelled>
					</>
				)}
				<Labelled
					label={trial ? 'Credits to try with' : 'Credits included each month'}
					hint={plan.includedCredits ? `Worth ${usd(plan.includedCredits * creditUsd)}` : 'None: they buy packs or use their own key'}>
					<Num
						value={plan.includedCredits}
						onChange={n => set({ includedCredits: Math.round(n) })}
						suffix='credits'
					/>
				</Labelled>
				<Labelled label='Hades agents'>
					<Num
						value={plan.agents}
						onChange={n => set({ agents: Math.round(n) })}
					/>
				</Labelled>
				<Labelled label='Websites'>
					<Num
						value={plan.websites}
						onChange={n => set({ websites: Math.round(n) })}
					/>
				</Labelled>
				<Labelled label='Team seats'>
					<Num
						value={plan.seats}
						onChange={n => set({ seats: Math.round(n) })}
					/>
				</Labelled>
				<Box gridColumn={{ md: 'span 3' }}>
					<Labelled
						label='What it includes'
						hint='One per line'>
						<Textarea
							size='sm'
							rows={3}
							value={plan.features.join('\n')}
							onChange={e => set({ features: e.target.value.split('\n').slice(0, 30) })}
						/>
					</Labelled>
				</Box>
			</Grid>
		</Box>
	);
};

const PacksTable: FC<{ packs: HadesPack[]; creditUsd: number; onChange: (p: HadesPack[]) => void }> = ({ packs, creditUsd, onChange }) => {
	const set = (i: number, patch: Partial<HadesPack>) => onChange(packs.map((p, j) => (j === i ? { ...p, ...patch } : p)));
	return (
		<Flex
			direction='column'
			gap={2}>
			<Grid
				templateColumns='1fr 1fr 1fr 1.3fr auto auto'
				gap={3}
				fontSize='xs'
				color='fg.muted'
				display={{ base: 'none', md: 'grid' }}>
				<Text>Credits</Text>
				<Text>Price in dollars</Text>
				<Text>Price in taka</Text>
				<Text>Each credit</Text>
				<Text>Offered</Text>
				<Box w='24px' />
			</Grid>
			{packs.map((p, i) => {
				const each = p.credits ? p.priceUsd / p.credits : 0;
				const off = creditUsd ? 1 - each / creditUsd : 0;
				return (
					<Grid
						key={i}
						templateColumns={{ base: '1fr 1fr', md: '1fr 1fr 1fr 1.3fr auto auto' }}
						gap={3}
						alignItems='center'>
						<Num
							aria-label='Credits'
							value={p.credits}
							onChange={n => set(i, { credits: Math.round(n) })}
						/>
						<Num
							aria-label='Price in dollars'
							value={p.priceUsd}
							onChange={priceUsd => set(i, { priceUsd })}
							suffix='$'
						/>
						<Num
							aria-label='Price in taka'
							value={p.priceBdt}
							onChange={priceBdt => set(i, { priceBdt })}
							suffix='৳'
						/>
						<Text fontSize='xs'>
							{usd(each, 4)}
							{off > 0.0005 && (
								<Text
									as='span'
									color='green.fg'>
									{' '}
									· {Math.round(off * 100)}% off
								</Text>
							)}
							{off < -0.0005 && (
								<Text
									as='span'
									color='orange.fg'>
									{' '}
									· above the credit’s price
								</Text>
							)}
						</Text>
						<On
							checked={p.active}
							onChange={active => set(i, { active })}
							label=''
						/>
						<IconButton
							aria-label='Remove this pack'
							size='xs'
							variant='ghost'
							colorPalette='red'
							onClick={() => onChange(packs.filter((_, j) => j !== i))}>
							<Trash2 size={14} />
						</IconButton>
					</Grid>
				);
			})}
			{!packs.length && (
				<Text
					fontSize='sm'
					color='fg.muted'>
					No packs: customers can only use their own key.
				</Text>
			)}
		</Flex>
	);
};

const HadesPlansPage = () => {
	const { data, isLoading, error } = useGetHadesPricingQuery();
	const [save, saving] = useSaveHadesPlansMutation();
	const [draft, setDraft] = useState<HadesPlanSettings>(pick());

	useEffect(() => {
		if (data) setDraft(pick(data));
	}, [data]);

	const changed = useMemo(() => !!data && JSON.stringify(pick(data)) !== JSON.stringify(draft), [data, draft]);
	const creditUsd = data?.creditUsd || 0.01;

	const onSave = async () => {
		const clean = {
			...draft,
			plans: draft.plans.map(p => ({ ...p, features: p.features.map(f => f.trim()).filter(Boolean) })),
		};
		try {
			await save(clean).unwrap();
			toaster.create({ type: 'success', title: 'Saved.' });
		} catch (err) {
			toaster.create({ type: 'error', title: said(err, 'That didn’t save. Try again.') });
		}
	};

	return (
		<Layout
			title='Plans & fees'
			path='hades-plans'>
			<Flex
				direction='column'
				gap={4}
				pt={{ base: 2, md: 4 }}
				pb={24}
				maxW='960px'>
				<Box>
					<PageTitle
						icon={<BadgeDollarSign size={20} />}
						title='Plans & fees'>
						What customers pay for Hades. Every plan has a basic fee for the platform. AI is paid separately, with Hades credits
						or the customer’s own key.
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
						{!data.plansUpdatedAt && (
							<Text
								fontSize='xs'
								color='fg.muted'>
								Not saved yet. These are the website’s plans and the suggested packs.
							</Text>
						)}
						<Panel
							title='Plans'
							subtitle='The basic fee. It pays for the panel, channels, storage and support, never for AI.'
							actions={
								<Flex
									gap={3}
									align='center'>
									<DocLink
										guide={GUIDE}
										section='plans'
									/>
									<Button
										size='xs'
										variant='outline'
										disabled={draft.plans.length >= 20}
										onClick={() => setDraft(d => ({ ...d, plans: [...d.plans, newPlan(d.plans.length + 1)] }))}>
										<Plus size={14} />
										Add a plan
									</Button>
								</Flex>
							}>
							<Flex
								direction='column'
								gap={3}>
								{draft.plans.map((p, i) => (
									<PlanCard
										key={i}
										plan={p}
										creditUsd={creditUsd}
										onChange={next => setDraft(d => ({ ...d, plans: d.plans.map((x, j) => (j === i ? next : x)) }))}
										onRemove={() => setDraft(d => ({ ...d, plans: d.plans.filter((_, j) => j !== i) }))}
									/>
								))}
								{!draft.plans.length && (
									<Text
										fontSize='sm'
										color='fg.muted'>
										No plans yet.
									</Text>
								)}
							</Flex>
						</Panel>

						<Panel
							title='Credit packs'
							subtitle={`What customers on Hades credits buy. One credit is ${usd(creditUsd, 3)} (${taka(data.creditBdt)}), set on Token pricing.`}
							actions={
								<Flex
									gap={3}
									align='center'>
									<DocLink
										guide={GUIDE}
										section='packs'
									/>
									<Button
										size='xs'
										variant='outline'
										disabled={draft.packs.length >= 20}
										onClick={() => setDraft(d => ({ ...d, packs: [...d.packs, { credits: 1000, priceUsd: 1000 * creditUsd, priceBdt: 1000 * data.creditBdt, active: true }] }))}>
										<Plus size={14} />
										Add a pack
									</Button>
								</Flex>
							}>
							<Flex
								direction='column'
								gap={5}>
								<PacksTable
									packs={draft.packs}
									creditUsd={creditUsd}
									onChange={packs => setDraft(d => ({ ...d, packs }))}
								/>
								<Box maxW='320px'>
									<Labelled
										label='Bought credits last'
										hint='0 = they never run out of date'>
										<Num
											value={draft.creditExpiryMonths}
											onChange={n => setDraft(d => ({ ...d, creditExpiryMonths: Math.round(n) }))}
											suffix='months'
										/>
									</Labelled>
								</Box>
							</Flex>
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
						Unsaved changes
					</Text>
					<Button
						variant='outline'
						onClick={() => data && setDraft(pick(data))}>
						Discard
					</Button>
					<Button
						loading={saving.isLoading}
						onClick={onSave}>
						Save
					</Button>
				</Flex>
			)}
		</Layout>
	);
};

export default HadesPlansPage;
