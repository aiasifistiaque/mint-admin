'use client';

import { FC, FormEvent, useEffect, useState } from 'react';
import { Badge, Box, Button, Field, Flex, Grid, Input, Spinner, Text } from '@chakra-ui/react';
import { Check, Sparkles } from 'lucide-react';
import {
	HadesAiName,
	HadesAiSettings,
	HadesKeyedAi,
	Layout,
	PromptDialog,
	useGetHadesAiQuery,
	useGetHadesPricingQuery,
	useSaveHadesAiMutation,
	useTestHadesAiMutation,
} from '@/components/library';
import { Dropdown, Panel } from '@/components/library/cl';
import { PasswordInput } from '@/components/ui/password-input';
import { toaster } from '@/components/ui/toaster';
import { DocLink, PageTitle, said } from './_components/shared';

/**
 * Hades → Hades AI (super admin): which AI every agent on "Hades AI" answers with — Anthropic, OpenAI, Gemini or the
 * RunPod model — and Thinkcrypt's key and model for each (backend docs/hades-panel HD-31). Customers never see any of it.
 */

const GUIDE = '/docs/hades-ai';

const AIS: { id: HadesAiName; name: string; blurb: string; placeholder?: string; keyHint?: string }[] = [
	{ id: 'anthropic', name: 'Anthropic', blurb: 'Claude. Recommended: the prices on Token pricing are Anthropic’s.', placeholder: 'sk-ant-…', keyHint: 'From the Anthropic Console' },
	{ id: 'openai', name: 'OpenAI', blurb: 'ChatGPT’s models.', placeholder: 'sk-…', keyHint: 'From platform.openai.com' },
	{ id: 'gemini', name: 'Google Gemini', blurb: 'Google’s models.', placeholder: 'AIza…', keyHint: 'From Google AI Studio' },
	{ id: 'runpod', name: 'RunPod', blurb: 'Mint’s own Qwen model. No key to paste, but it can’t save leads.' },
];

const nameOf = (id: HadesAiName) => AIS.find(a => a.id === id)?.name || id;

/** The cards that pick the AI. Picking one asks first: every agent on Hades AI switches with it. */
const Chooser: FC<{ data: HadesAiSettings; onPick: (id: HadesAiName) => void }> = ({ data, onPick }) => (
	<Grid
		templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)' }}
		gap={3}>
		{AIS.map(ai => {
			const chosen = data.provider === ai.id;
			const keyed = ai.id !== 'runpod' ? data.ais[ai.id as HadesKeyedAi] : null;
			return (
				<Box
					key={ai.id}
					as='button'
					textAlign='left'
					borderWidth={chosen ? '2px' : '1px'}
					borderColor={chosen ? 'colorPalette.solid' : 'border'}
					colorPalette='blue'
					borderRadius='md'
					p={chosen ? '11px' : 3}
					bg={chosen ? 'colorPalette.subtle' : 'bg.panel'}
					cursor={chosen ? 'default' : 'pointer'}
					_hover={chosen ? undefined : { borderColor: 'border.emphasized' }}
					onClick={() => !chosen && onPick(ai.id)}>
					<Flex
						align='center'
						gap={2}
						mb={1}>
						<Text
							fontWeight='600'
							fontSize='sm'>
							{ai.name}
						</Text>
						{chosen && <Check size={14} />}
						<Box flex={1} />
						{keyed ? (
							<Badge
								size='sm'
								colorPalette={keyed.hasKey ? 'green' : 'gray'}>
								{keyed.hasKey ? `Key •••• ${keyed.apiKeyLast4}` : 'No key'}
							</Badge>
						) : (
							<Badge
								size='sm'
								colorPalette='gray'>
								No key needed
							</Badge>
						)}
					</Flex>
					<Text
						fontSize='xs'
						color='fg.muted'>
						{ai.blurb}
					</Text>
					{keyed && (
						<Text
							fontSize='xs'
							mt={1}
							fontFamily='mono'>
							{keyed.model}
						</Text>
					)}
				</Box>
			);
		})}
	</Grid>
);

/** One AI's key and model, with Test and Save. */
const KeyPanel: FC<{ ai: (typeof AIS)[number]; data: HadesAiSettings; priced?: string[] }> = ({ ai, data, priced }) => {
	const id = ai.id as HadesKeyedAi;
	const saved = data.ais[id];
	const [save, saving] = useSaveHadesAiMutation();
	const [test, testing] = useTestHadesAiMutation();
	const [model, setModel] = useState(saved.model);
	const [key, setKey] = useState('');
	const [replacing, setReplacing] = useState(false);
	const [removing, setRemoving] = useState(false);

	useEffect(() => setModel(saved.model), [saved.model]);

	const asks = !saved.hasKey || replacing;
	const changed = model.trim() !== saved.model || !!key.trim();
	const typed = { ai: id, model: model.trim(), ...(key.trim() && { apiKey: key.trim() }) };
	const choices = data.models?.[id];
	const unpriced = !!priced && !!model.trim() && !priced.includes(model.trim());

	const onSave = async (e: FormEvent) => {
		e.preventDefault();
		try {
			await save(typed).unwrap();
			setKey('');
			setReplacing(false);
			toaster.create({ type: 'success', title: 'Saved.' });
		} catch (err) {
			toaster.create({ type: 'error', title: said(err, 'That didn’t save. Try again.') });
		}
	};

	const onTest = async () => {
		try {
			const out = await test(typed).unwrap();
			toaster.create({ type: 'success', title: `${ai.name} answered in ${(out.ms / 1000).toFixed(1)} s.` });
		} catch (err) {
			toaster.create({ type: 'error', title: said(err, 'The test didn’t go through. Try again.') });
		}
	};

	return (
		<Panel
			title={
				<Flex
					as='span'
					display='inline-flex'
					align='center'
					gap={2}>
					{ai.name}
					{data.provider === id && (
						<Badge
							size='sm'
							colorPalette='blue'>
							Chosen
						</Badge>
					)}
				</Flex>
			}
			subtitle={ai.keyHint}
			actions={
				<DocLink
					guide={GUIDE}
					section='keys'
				/>
			}>
			<Box
				as='form'
				onSubmit={onSave}>
				<Flex
					direction='column'
					gap={4}>
					<Field.Root>
						<Field.Label>API key</Field.Label>
						{asks ? (
							<PasswordInput
								autoComplete='off'
								value={key}
								placeholder={ai.placeholder}
								maxLength={400}
								onChange={e => setKey(e.target.value)}
							/>
						) : (
							<Flex
								gap={2}
								align='center'
								w='full'>
								<Text
									flex={1}
									fontSize='13px'
									fontFamily='mono'>
									Saved •••• {saved.apiKeyLast4}
								</Text>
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
						<Field.HelperText>Stored encrypted and never shown again.</Field.HelperText>
					</Field.Root>
					<Field.Root invalid={unpriced}>
						<Field.Label>Model</Field.Label>
						{choices?.length ? (
							<Dropdown
								value={model}
								onChange={setModel}
								items={[...choices, ...(!model || choices.some(m => m.value === model) ? [] : [{ value: model, label: model }])]}
							/>
						) : (
							<Input
								fontFamily='mono'
								value={model}
								maxLength={120}
								onChange={e => setModel(e.target.value)}
							/>
						)}
						{unpriced ? (
							<Field.ErrorText>This model has no price on Token pricing, so its replies can’t be charged in credits. Add it there.</Field.ErrorText>
						) : (
							!choices?.length && <Field.HelperText>Exactly as {ai.name} writes it in its docs.</Field.HelperText>
						)}
					</Field.Root>
					<Flex
						gap={2}
						justify='flex-end'>
						<Button
							type='button'
							variant='outline'
							loading={testing.isLoading}
							disabled={!key.trim() && !saved.hasKey}
							onClick={onTest}>
							Test
						</Button>
						<Button
							type='submit'
							loading={saving.isLoading}
							disabled={!changed || !model.trim()}>
							Save
						</Button>
					</Flex>
				</Flex>
			</Box>

			<PromptDialog
				open={removing}
				onClose={() => setRemoving(false)}
				tone='danger'
				title={`Remove the ${ai.name} key?`}
				description={
					data.provider === id
						? `${ai.name} is the chosen AI, so Hades AI answers on the RunPod model straight away, until you add a key again.`
						: `Nothing changes for customers: ${nameOf(data.provider)} is the chosen AI.`
				}
				confirmLabel='Remove'
				loading={saving.isLoading}
				onConfirm={async () => {
					try {
						await save({ ai: id, clearKey: true }).unwrap();
						setRemoving(false);
						setKey('');
						toaster.create({ type: 'success', title: 'Key removed.' });
					} catch (err) {
						toaster.create({ type: 'error', title: said(err, 'That didn’t go through. Try again.') });
					}
				}}
			/>
		</Panel>
	);
};

/** The most replies one agent gives a day on Hades AI. An owner's own "replies a day" can only go lower. */
const CapPanel: FC<{ data: HadesAiSettings }> = ({ data }) => {
	const [save, saving] = useSaveHadesAiMutation();
	const saved = data.dailyCap ?? 500;
	const [cap, setCap] = useState(String(saved));
	useEffect(() => setCap(String(saved)), [saved]);
	const n = Math.floor(Number(cap));
	const valid = Number.isFinite(n) && n >= 1 && n <= 1000000;

	const onSave = async (e: FormEvent) => {
		e.preventDefault();
		try {
			await save({ dailyCap: n }).unwrap();
			toaster.create({ type: 'success', title: 'Saved.' });
		} catch (err) {
			toaster.create({ type: 'error', title: said(err, 'That didn’t save. Try again.') });
		}
	};

	return (
		<Panel
			title='Replies a day'
			subtitle='The most one agent answers in a day on Hades AI.'
			actions={
				<DocLink
					guide={GUIDE}
					section='limit'
				/>
			}>
			<Box
				as='form'
				onSubmit={onSave}>
				<Flex
					direction='column'
					gap={4}>
					<Field.Root invalid={!valid}>
						<Field.Label>Most replies, per agent, per day</Field.Label>
						<Input
							type='number'
							min={1}
							max={1000000}
							value={cap}
							onChange={e => setCap(e.target.value)}
						/>
						{valid ? (
							<Field.HelperText>Customers can set theirs lower on their Chatbot page, never higher. After it, visitors get the fallback message.</Field.HelperText>
						) : (
							<Field.ErrorText>A whole number from 1 to 1,000,000.</Field.ErrorText>
						)}
					</Field.Root>
					<Flex justify='flex-end'>
						<Button
							type='submit'
							loading={saving.isLoading}
							disabled={!valid || n === saved}>
							Save
						</Button>
					</Flex>
				</Flex>
			</Box>
		</Panel>
	);
};

const HadesAiPage = () => {
	const { data, isLoading, error } = useGetHadesAiQuery();
	const { data: pricing } = useGetHadesPricingQuery();
	const [save, saving] = useSaveHadesAiMutation();
	const [picking, setPicking] = useState<HadesAiName | null>(null);

	const priced = pricing?.models?.map(m => m.model);
	const pickedKeyless = picking && picking !== 'runpod' && !data?.ais[picking as HadesKeyedAi]?.hasKey;

	return (
		<Layout
			title='Hades AI'
			path='hades-ai'>
			<Flex
				direction='column'
				gap={4}
				pt={{ base: 2, md: 4 }}
				pb={10}
				maxW='760px'>
				<Box>
					<PageTitle
						icon={<Sparkles size={20} />}
						title='Hades AI'>
						The AI that answers when a customer picks Hades AI instead of their own key. Every one of those replies is billed to
						the account whose key is saved here.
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
							title='Which AI answers'
							subtitle={
								data.answering === data.provider
									? `Hades AI answers with ${nameOf(data.provider)}${data.provider !== 'runpod' ? ` (${data.ais[data.provider as HadesKeyedAi].model})` : ''}.`
									: `${nameOf(data.provider)} is chosen but has no key, so Hades AI answers on the RunPod model.`
							}
							actions={
								<DocLink
									guide={GUIDE}
									section='choose'
								/>
							}>
							<Chooser
								data={data}
								onPick={setPicking}
							/>
						</Panel>

						<CapPanel data={data} />

						{AIS.filter(ai => ai.id !== 'runpod').map(ai => (
							<KeyPanel
								key={ai.id}
								ai={ai}
								data={data}
								priced={priced}
							/>
						))}
					</>
				)}
			</Flex>

			<PromptDialog
				open={!!picking}
				onClose={() => setPicking(null)}
				tone='default'
				title={picking ? `Switch Hades AI to ${nameOf(picking)}?` : ''}
				description={
					pickedKeyless
						? `${picking && nameOf(picking)} has no key yet, so Hades AI answers on the RunPod model until you add one below.`
						: 'Every agent on Hades AI answers with it from its next reply.'
				}
				confirmLabel='Switch'
				loading={saving.isLoading}
				onConfirm={async () => {
					if (!picking) return;
					try {
						await save({ provider: picking }).unwrap();
						toaster.create({ type: 'success', title: `Hades AI now uses ${nameOf(picking)}.` });
						setPicking(null);
					} catch (err) {
						toaster.create({ type: 'error', title: said(err, 'That didn’t go through. Try again.') });
					}
				}}
			/>
		</Layout>
	);
};

export default HadesAiPage;
