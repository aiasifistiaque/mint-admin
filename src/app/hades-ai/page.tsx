'use client';

import { FC, FormEvent, useEffect, useState } from 'react';
import { Box, Button, Field, Flex, Link, Spinner, Text } from '@chakra-ui/react';
import { ExternalLink, Sparkles } from 'lucide-react';
import { Layout, PromptDialog, useGetHadesAiQuery, useSaveHadesAiMutation, useTestHadesAiMutation } from '@/components/library';
import { Dropdown, Panel } from '@/components/library/cl';
import { docsPath } from '@/components/library/config/lib/constants/panel';
import { PasswordInput } from '@/components/ui/password-input';
import { toaster } from '@/components/ui/toaster';

/**
 * Hades → Hades AI (super admin): the Anthropic key and model that every agent on "Hades AI" answers with
 * (backend docs/hades-panel HD-31). Customers never see either.
 */

const GUIDE = docsPath('/docs/hades-ai');

const DocLink: FC<{ section: string }> = ({ section }) => (
	<Link
		href={`${GUIDE}#${section}`}
		target='_blank'
		rel='noopener noreferrer'
		display='inline-flex'
		alignItems='center'
		gap={1}
		fontSize='xs'
		color='fg.muted'
		flexShrink={0}
		_hover={{ color: 'fg', textDecoration: 'underline' }}>
		How this works
		<ExternalLink size={11} />
	</Link>
);

const said = (err: any, fallback: string) => err?.data?.message || fallback;

const HadesAiPage = () => {
	const { data, isLoading, error } = useGetHadesAiQuery();
	const [save, saving] = useSaveHadesAiMutation();
	const [test, testing] = useTestHadesAiMutation();
	const [model, setModel] = useState('');
	const [key, setKey] = useState('');
	const [replacing, setReplacing] = useState(false);
	const [removing, setRemoving] = useState(false);

	useEffect(() => {
		if (data?.model) setModel(data.model);
	}, [data?.model]);

	const asks = !data?.hasKey || replacing;
	const changed = !!data && (model !== data.model || !!key.trim());
	const typed = { model, ...(key.trim() && { apiKey: key.trim() }) };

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
			toaster.create({ type: 'success', title: `It answered in ${(out.ms / 1000).toFixed(1)} s.` });
		} catch (err) {
			toaster.create({ type: 'error', title: said(err, 'The test didn’t go through. Try again.') });
		}
	};

	const models = data?.models || [];

	return (
		<Layout
			title='Hades AI'
			path='hades-ai'>
			<Flex
				direction='column'
				gap={2}
				pt={{ base: 2, md: 4 }}
				pb={10}
				maxW='640px'>
				<Flex
					align='center'
					gap={2}>
					<Sparkles size={20} />
					<Text
						as='h1'
						fontSize='xl'
						fontWeight='600'
						letterSpacing='-0.01em'>
						Hades AI
					</Text>
				</Flex>
				<Text
					fontSize='sm'
					color='fg.muted'
					mb={4}>
					The key and model used when a customer picks Hades AI. Every one of those replies is billed to this Anthropic account.
				</Text>

				{isLoading ? (
					<Spinner size='sm' />
				) : error || !data ? (
					<Text
						fontSize='sm'
						color='red.fg'>
						{said(error, 'These settings didn’t load. Reload the page.')}
					</Text>
				) : (
					<Panel
						title='Anthropic'
						subtitle={data.hasKey ? 'Hades AI answers with this key and model.' : 'No key yet, so Hades AI answers on the RunPod model.'}
						actions={<DocLink section='setup' />}>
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
											placeholder='sk-ant-…'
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
												Saved •••• {data.apiKeyLast4}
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
								<Field.Root>
									<Field.Label>Model</Field.Label>
									<Dropdown
										value={model}
										onChange={setModel}
										items={[...models, ...(!model || models.some(m => m.value === model) ? [] : [{ value: model, label: model }])]}
									/>
								</Field.Root>
								<Flex
									gap={2}
									justify='flex-end'>
									<Button
										type='button'
										variant='outline'
										loading={testing.isLoading}
										disabled={!key.trim() && !data.hasKey}
										onClick={onTest}>
										Test
									</Button>
									<Button
										type='submit'
										loading={saving.isLoading}
										disabled={!changed}>
										Save
									</Button>
								</Flex>
							</Flex>
						</Box>
					</Panel>
				)}
			</Flex>

			<PromptDialog
				open={removing}
				onClose={() => setRemoving(false)}
				tone='danger'
				title='Remove the Anthropic key?'
				description='Hades AI stops using Anthropic straight away and answers on the RunPod model until you add a key again.'
				confirmLabel='Remove'
				loading={saving.isLoading}
				onConfirm={async () => {
					try {
						await save({ clearKey: true }).unwrap();
						setRemoving(false);
						setKey('');
						toaster.create({ type: 'success', title: 'Key removed.' });
					} catch (err) {
						toaster.create({ type: 'error', title: said(err, 'That didn’t go through. Try again.') });
					}
				}}
			/>
		</Layout>
	);
};

export default HadesAiPage;
