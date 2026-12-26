'use client';

import { FC, FormEvent, ReactNode, useState } from 'react';
import { Alert, Badge, Box, Button, Field, Flex, Grid, Link, Spinner, Table, Text } from '@chakra-ui/react';
import { Check, CreditCard } from 'lucide-react';
import {
	HadesGateway,
	HadesPayAccount,
	HadesPayMode,
	HadesPaymentSettings,
	HadesPurchaseRow,
	Layout,
	PromptDialog,
	useChooseHadesGatewayMutation,
	useConnectHadesGatewayMutation,
	useForgetHadesGatewayMutation,
	useGetHadesPaymentsQuery,
	useGetHadesPurchasesQuery,
} from '@/components/library';
import { CopyValue, Panel, dateTime } from '@/components/library/cl';
import { PasswordInput } from '@/components/ui/password-input';
import { toaster } from '@/components/ui/toaster';
import { DocLink, PageTitle, said, usd } from '../hades-ai/_components/shared';

/**
 * Hades → Payments (super admin): who takes the money when a Hades customer buys credits or a plan — Polar or Paddle —
 * on its sandbox or its live account, and the key of each (backend docs/hades-panel HD-24).
 */

const GUIDE = '/docs/hades-payments';

const GATEWAYS: { id: HadesGateway; name: string; blurb: string; keyName: string; placeholder: Record<HadesPayMode, string>; site: Record<HadesPayMode, string>; where: string }[] = [
	{
		id: 'polar',
		name: 'Polar',
		blurb: 'Customers pay on Polar’s own page.',
		keyName: 'Access token',
		placeholder: { sandbox: 'polar_oat_…', live: 'polar_oat_…' },
		site: { sandbox: 'https://sandbox.polar.sh', live: 'https://polar.sh' },
		where: 'Settings → Access Tokens',
	},
	{
		id: 'paddle',
		name: 'Paddle',
		blurb: 'Paddle’s checkout opens on the Hades panel.',
		keyName: 'API key',
		placeholder: { sandbox: 'pdl_sdbx_apikey_…', live: 'pdl_live_apikey_…' },
		site: { sandbox: 'https://sandbox-vendors.paddle.com', live: 'https://vendors.paddle.com' },
		where: 'Developer Tools → Authentication',
	},
];

const MODES: { id: HadesPayMode; name: string; blurb: string }[] = [
	{ id: 'sandbox', name: 'Sandbox', blurb: 'Test cards, no real money.' },
	{ id: 'live', name: 'Live', blurb: 'Real cards, real money.' },
];

const nameOf = (id: HadesGateway) => GATEWAYS.find(g => g.id === id)!.name;
const accountWord = (mode: HadesPayMode) => (mode === 'live' ? 'live account' : 'sandbox');
const host = (url: string) => url.replace('https://', '');

/** A card that picks one of a few; the chosen one is ticked. */
const Pick: FC<{ chosen: boolean; title: string; badge?: ReactNode; onPick: () => void; children: ReactNode }> = ({ chosen, title, badge, onPick, children }) => (
	<Box
		as='button'
		aria-pressed={chosen}
		display='flex'
		flexDirection='column'
		justifyContent='flex-start'
		textAlign='left'
		borderWidth={chosen ? '2px' : '1px'}
		borderColor={chosen ? 'colorPalette.solid' : 'border'}
		colorPalette='blue'
		borderRadius='md'
		p={chosen ? '11px' : 3}
		bg={chosen ? 'colorPalette.subtle' : 'bg.panel'}
		cursor={chosen ? 'default' : 'pointer'}
		_hover={chosen ? undefined : { borderColor: 'border.emphasized' }}
		onClick={() => !chosen && onPick()}>
		<Flex
			align='center'
			gap={2}
			w='full'
			mb={1}>
			<Text
				fontWeight='600'
				fontSize='sm'>
				{title}
			</Text>
			{chosen && <Check size={14} />}
			<Box flex={1} />
			{badge}
		</Flex>
		<Text
			fontSize='xs'
			color='fg.muted'>
			{children}
		</Text>
	</Box>
);

const State: FC<{ account: HadesPayAccount }> = ({ account: a }) => (
	<Badge
		size='sm'
		colorPalette={!a.hasKey ? 'gray' : a.ready && !a.problems.length ? 'green' : 'orange'}>
		{!a.hasKey ? 'No key' : !a.ready ? 'Not finished' : a.problems.length ? 'Check needed' : 'Ready'}
	</Badge>
);

/** One account (a gateway's sandbox, or its live one): its key, what connecting it found, and its webhook. */
const Account: FC<{ gateway: (typeof GATEWAYS)[number]; mode: HadesPayMode; account: HadesPayAccount; needs: string[]; inUse: boolean }> = ({ gateway: g, mode, account: a, needs, inUse }) => {
	const [connect, connecting] = useConnectHadesGatewayMutation();
	const [forget, forgetting] = useForgetHadesGatewayMutation();
	const [key, setKey] = useState('');
	const [replacing, setReplacing] = useState(false);
	const [removing, setRemoving] = useState(false);
	const [byHand, setByHand] = useState(false);
	const [webhookSecret, setWebhookSecret] = useState('');
	const [clientToken, setClientToken] = useState('');
	const asks = !a.hasKey || replacing;

	const run = async (typed: { apiKey?: string; webhookSecret?: string; clientToken?: string }) => {
		try {
			const out = (await connect({ gateway: g.id, mode, ...typed }).unwrap()).gateways[g.id][mode];
			setKey('');
			setReplacing(false);
			setWebhookSecret('');
			setClientToken('');
			setByHand(false);
			toaster.create(
				out.ready && !out.problems.length
					? { type: 'success', title: `${g.name}’s ${accountWord(mode)} is ready.` }
					: { type: 'warning', title: 'The key is saved, but something is missing. It’s listed under the key.' }
			);
		} catch (err) {
			toaster.create({ type: 'error', title: said(err, 'That didn’t save. Try again.') });
		}
	};

	return (
		<Box
			borderTopWidth='1px'
			pt={4}>
			<Flex
				align='center'
				gap={2}
				mb={3}>
				<Text
					fontWeight='600'
					fontSize='sm'>
					{mode === 'live' ? 'Live account' : 'Sandbox account'}
				</Text>
				<State account={a} />
				<Box flex={1} />
				<Link
					href={g.site[mode]}
					target='_blank'
					rel='noopener noreferrer'
					fontSize='xs'
					color='fg.muted'>
					{host(g.site[mode])}
				</Link>
			</Flex>

			<Box
				as='form'
				onSubmit={(e: FormEvent) => {
					e.preventDefault();
					if (key.trim()) run({ apiKey: key.trim() });
				}}>
				<Field.Root>
					<Field.Label>{g.keyName}</Field.Label>
					{asks ? (
						<Flex
							gap={2}
							w='full'
							direction={{ base: 'column', sm: 'row' }}>
							<PasswordInput
								autoComplete='off'
								value={key}
								placeholder={g.placeholder[mode]}
								maxLength={400}
								onChange={e => setKey(e.target.value)}
							/>
							<Flex
								gap={2}
								justify='flex-end'>
								{replacing && (
									<Button
										type='button'
										variant='ghost'
										onClick={() => {
											setReplacing(false);
											setKey('');
										}}>
										Cancel
									</Button>
								)}
								<Button
									type='submit'
									loading={connecting.isLoading}
									disabled={!key.trim()}>
									Connect
								</Button>
							</Flex>
						</Flex>
					) : (
						<Flex
							gap={2}
							align='center'
							wrap='wrap'
							w='full'>
							<Text
								flex={1}
								minW='160px'
								fontSize='13px'>
								{a.accountName ? `${a.accountName} ` : ''}
								<Text
									as='span'
									fontFamily='mono'
									color='fg.muted'>
									•••• {a.apiKeyLast4}
								</Text>
							</Text>
							<Button
								type='button'
								size='xs'
								variant='outline'
								loading={connecting.isLoading}
								onClick={() => run({})}>
								Check again
							</Button>
							<Button
								type='button'
								size='xs'
								variant='outline'
								onClick={() => setReplacing(true)}>
								Replace
							</Button>
							<Button
								type='button'
								size='xs'
								variant='ghost'
								colorPalette='red'
								onClick={() => setRemoving(true)}>
								Remove
							</Button>
						</Flex>
					)}
					{asks && (
						<Field.HelperText>
							Make it in {g.where} at {host(g.site[mode])}, with no expiry and these {g.id === 'polar' ? 'scopes' : 'permissions'}:{' '}
							<Text
								as='span'
								fontFamily='mono'
								fontSize='11px'
								wordBreak='break-word'>
								{needs.join(', ')}
							</Text>
						</Field.HelperText>
					)}
				</Field.Root>
			</Box>

			{a.problems.length > 0 && (
				<Alert.Root
					status='warning'
					size='sm'
					mt={3}>
					<Alert.Indicator />
					<Alert.Content>
						{a.problems.map(p => (
							<Alert.Description key={p}>{p}</Alert.Description>
						))}
					</Alert.Content>
				</Alert.Root>
			)}

			{a.hasKey && (
				<Box mt={3}>
					<Button
						type='button'
						size='xs'
						variant='plain'
						px={0}
						color='fg.muted'
						aria-expanded={byHand}
						onClick={() => setByHand(v => !v)}>
						{byHand ? 'Hide webhook' : 'Webhook'}
					</Button>
					{byHand && (
						<Flex
							as='form'
							direction='column'
							gap={3}
							mt={2}
							onSubmit={(e: FormEvent) => {
								e.preventDefault();
								run({ ...(webhookSecret.trim() && { webhookSecret: webhookSecret.trim() }), ...(clientToken.trim() && { clientToken: clientToken.trim() }) });
							}}>
							<Text
								fontSize='xs'
								color='fg.muted'>
								Connecting sets this up at {g.name}. Fill these in only if it couldn’t.
							</Text>
							<Box>
								<Text
									fontSize='xs'
									fontWeight='500'
									mb={1}>
									Address {g.name} calls
								</Text>
								<CopyValue
									value={a.webhookUrl}
									ariaLabel='Copy the webhook address'
								/>
							</Box>
							<Field.Root>
								<Field.Label fontSize='xs'>Webhook secret {a.hasWebhook && '(saved)'}</Field.Label>
								<PasswordInput
									autoComplete='off'
									size='sm'
									value={webhookSecret}
									maxLength={400}
									onChange={e => setWebhookSecret(e.target.value)}
								/>
							</Field.Root>
							{g.id === 'paddle' && (
								<Field.Root>
									<Field.Label fontSize='xs'>Client-side token {a.hasClientToken && '(saved)'}</Field.Label>
									<PasswordInput
										autoComplete='off'
										size='sm'
										value={clientToken}
										placeholder={mode === 'live' ? 'live_…' : 'test_…'}
										maxLength={400}
										onChange={e => setClientToken(e.target.value)}
									/>
								</Field.Root>
							)}
							<Flex justify='flex-end'>
								<Button
									type='submit'
									size='sm'
									loading={connecting.isLoading}
									disabled={!webhookSecret.trim() && !clientToken.trim()}>
									Save
								</Button>
							</Flex>
						</Flex>
					)}
				</Box>
			)}

			<PromptDialog
				open={removing}
				onClose={() => setRemoving(false)}
				tone='danger'
				title={`Remove ${g.name}’s ${mode} key?`}
				description={`${inUse ? 'Customers can’t buy anything until you add a key again. ' : ''}Renewals and refunds on this account stop reaching Hades. Subscriptions already sold keep charging at ${g.name}.`}
				confirmLabel='Remove'
				loading={forgetting.isLoading}
				onConfirm={async () => {
					try {
						await forget({ gateway: g.id, mode }).unwrap();
						setRemoving(false);
						toaster.create({ type: 'success', title: 'Key removed.' });
					} catch (err) {
						toaster.create({ type: 'error', title: said(err, 'That didn’t go through. Try again.') });
					}
				}}
			/>
		</Box>
	);
};

/** One gateway: which of its accounts is used, and both accounts. */
const GatewayPanel: FC<{ gateway: (typeof GATEWAYS)[number]; data: HadesPaymentSettings; onMode: (mode: HadesPayMode) => void }> = ({ gateway: g, data, onMode }) => {
	const d = data.gateways[g.id];
	const chosen = data.gateway === g.id;
	return (
		<Panel
			title={
				<Flex
					as='span'
					display='inline-flex'
					align='center'
					gap={2}>
					{g.name}
					{chosen && (
						<Badge
							size='sm'
							colorPalette='blue'>
							Chosen
						</Badge>
					)}
				</Flex>
			}
			subtitle='The account it uses, and the key of each.'
			actions={
				<DocLink
					guide={GUIDE}
					section={g.id}
				/>
			}>
			<Flex
				direction='column'
				gap={4}>
				<Grid
					templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }}
					gap={3}>
					{MODES.map(m => (
						<Pick
							key={m.id}
							chosen={d.mode === m.id}
							title={m.name}
							badge={<State account={d[m.id]} />}
							onPick={() => onMode(m.id)}>
							{m.blurb}
						</Pick>
					))}
				</Grid>
				{MODES.map(m => (
					<Account
						key={m.id}
						gateway={g}
						mode={m.id}
						account={d[m.id]}
						needs={d.needs}
						inUse={chosen && d.mode === m.id}
					/>
				))}
			</Flex>
		</Panel>
	);
};

const STATUS: Record<HadesPurchaseRow['status'], { word: string; color: string }> = {
	pending: { word: 'Not paid', color: 'gray' },
	paid: { word: 'Paid', color: 'green' },
	failed: { word: 'Failed', color: 'red' },
	refunded: { word: 'Refunded', color: 'orange' },
};

const Purchases = () => {
	const { data, isLoading, error } = useGetHadesPurchasesQuery();
	const rows = data?.purchases || [];
	return (
		<Panel
			title='Last payments'
			subtitle='The latest 50 checkouts, sandbox and live.'
			actions={
				<DocLink
					guide={GUIDE}
					section='payments'
				/>
			}>
			{isLoading ? (
				<Spinner size='sm' />
			) : error ? (
				<Text
					fontSize='sm'
					color='red.fg'>
					{said(error, 'The payments didn’t load. Reload the page.')}
				</Text>
			) : !rows.length ? (
				<Text
					fontSize='sm'
					color='fg.muted'>
					Nobody has bought anything yet.
				</Text>
			) : (
				<Box overflowX='auto'>
					<Table.Root size='sm'>
						<Table.Header>
							<Table.Row bg='transparent'>
								<Table.ColumnHeader>Customer</Table.ColumnHeader>
								<Table.ColumnHeader>Bought</Table.ColumnHeader>
								<Table.ColumnHeader textAlign='end'>Price</Table.ColumnHeader>
								<Table.ColumnHeader>Through</Table.ColumnHeader>
								<Table.ColumnHeader>Status</Table.ColumnHeader>
								<Table.ColumnHeader>When</Table.ColumnHeader>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{rows.map(p => (
								<Table.Row
									key={p.ref}
									bg='transparent'>
									<Table.Cell>
										{p.organization || '—'}
										<Text
											fontSize='xs'
											color='fg.muted'>
											{p.email}
										</Text>
									</Table.Cell>
									<Table.Cell minW='200px'>
										{p.name}
										{p.error && (
											<Text
												fontSize='xs'
												color='red.fg'
												maxW='320px'>
												{p.error}
											</Text>
										)}
									</Table.Cell>
									<Table.Cell textAlign='end'>
										{usd(p.amountUsd)}
										{p.payments > 1 && (
											<Text
												fontSize='xs'
												color='fg.muted'>
												paid {p.payments} times
											</Text>
										)}
									</Table.Cell>
									<Table.Cell whiteSpace='nowrap'>
										{nameOf(p.gateway)}
										{p.mode === 'sandbox' && (
											<Badge
												ml={2}
												size='sm'
												colorPalette='orange'>
												Sandbox
											</Badge>
										)}
									</Table.Cell>
									<Table.Cell>
										<Badge
											size='sm'
											colorPalette={STATUS[p.status].color}>
											{STATUS[p.status].word}
										</Badge>
									</Table.Cell>
									<Table.Cell whiteSpace='nowrap'>{dateTime(p.paidAt || p.createdAt)}</Table.Cell>
								</Table.Row>
							))}
						</Table.Body>
					</Table.Root>
				</Box>
			)}
		</Panel>
	);
};

type Asking = { gateway: HadesGateway | 'none' } | { gateway: HadesGateway; mode: HadesPayMode };

/** What the page says happens now, in one line. */
const now = (d: HadesPaymentSettings) => {
	if (d.gateway === 'none') return 'Nothing is for sale: customers see their credits, but can’t buy. Hades AI goes on answering when theirs run out.';
	const { mode } = d.gateways[d.gateway];
	if (!d.selling) return `${nameOf(d.gateway)}’s ${accountWord(mode)} isn’t connected yet, so customers can’t buy.`;
	return mode === 'live'
		? `Customers pay with ${nameOf(d.gateway)}, for real.`
		: `Customers check out on ${nameOf(d.gateway)}’s sandbox. Anyone can “pay” with a test card, for test credits only.`;
};

const HadesPaymentsPage = () => {
	const { data, isLoading, error } = useGetHadesPaymentsQuery();
	const [choose, choosing] = useChooseHadesGatewayMutation();
	const [asking, setAsking] = useState<Asking | null>(null);

	const ask = (() => {
		if (!asking || !data) return { title: '', description: '', label: 'Switch' };
		if (asking.gateway === 'none')
			return { title: 'Stop selling?', description: 'Customers can’t buy credits or plans until you pick a gateway again, and Hades AI answers for free once theirs run out. Subscriptions already sold keep renewing.', label: 'Stop selling' };
		const name = nameOf(asking.gateway);
		if ('mode' in asking) {
			const ready = data.gateways[asking.gateway][asking.mode].ready;
			const waits = ready || data.gateway !== asking.gateway ? '' : ` Its ${accountWord(asking.mode)} isn’t connected yet, so customers can’t buy until it is.`;
			return asking.mode === 'live'
				? { title: `Switch ${name} to live?`, description: `Checkouts take real money from real cards, and Hades AI stops for customers who run out of credits. Test credits and plans bought in the sandbox don’t carry over.${waits}`, label: 'Go live' }
				: { title: `Switch ${name} to the sandbox?`, description: `Checkouts stop taking real money and give test credits. Customers keep the credits they have, and Hades AI answers for free once those run out.${waits}`, label: 'Use the sandbox' };
		}
		const g = data.gateways[asking.gateway];
		return {
			title: `Take payments with ${name}?`,
			description: g[g.mode].ready
				? `The next checkout opens at ${name}, on its ${accountWord(g.mode)}. Subscriptions already sold stay where they were bought.`
				: `Its ${accountWord(g.mode)} isn’t connected yet, so customers can’t buy until you add its key below.`,
			label: 'Switch',
		};
	})();

	const onConfirm = async () => {
		if (!asking) return;
		try {
			await choose('mode' in asking ? { [asking.gateway]: { mode: asking.mode } } : { gateway: asking.gateway }).unwrap();
			setAsking(null);
			toaster.create({ type: 'success', title: 'Saved.' });
		} catch (err) {
			toaster.create({ type: 'error', title: said(err, 'That didn’t go through. Try again.') });
		}
	};

	return (
		<Layout
			title='Payments'
			path='hades-payments'>
			<Flex
				direction='column'
				gap={4}
				pt={{ base: 2, md: 4 }}
				pb={10}
				maxW='860px'>
				<Box>
					<PageTitle
						icon={<CreditCard size={20} />}
						title='Payments'>
						Who takes the money when a Hades customer buys credits or a plan. What’s for sale, and its price, is set on Plans & fees.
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
						<Panel
							title='Gateway'
							subtitle={now(data)}
							actions={
								<DocLink
									guide={GUIDE}
									section='choose'
								/>
							}>
							<Grid
								templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }}
								gap={3}>
								{GATEWAYS.map(g => (
									<Pick
										key={g.id}
										chosen={data.gateway === g.id}
										title={g.name}
										badge={
											<Badge
												size='sm'
												colorPalette={data.gateways[g.id].mode === 'live' ? 'green' : 'orange'}>
												{data.gateways[g.id].mode === 'live' ? 'Live' : 'Sandbox'}
											</Badge>
										}
										onPick={() => setAsking({ gateway: g.id })}>
										{g.blurb}
									</Pick>
								))}
								<Pick
									chosen={data.gateway === 'none'}
									title='None'
									onPick={() => setAsking({ gateway: 'none' })}>
									Nothing is for sale.
								</Pick>
							</Grid>
						</Panel>

						{GATEWAYS.map(g => (
							<GatewayPanel
								key={g.id}
								gateway={g}
								data={data}
								onMode={mode => setAsking({ gateway: g.id, mode })}
							/>
						))}

						<Purchases />
					</>
				)}
			</Flex>

			<PromptDialog
				open={!!asking}
				onClose={() => setAsking(null)}
				tone='default'
				title={ask.title}
				description={ask.description}
				confirmLabel={ask.label}
				loading={choosing.isLoading}
				onConfirm={onConfirm}
			/>
		</Layout>
	);
};

export default HadesPaymentsPage;
