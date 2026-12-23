'use client';

import { FC, useEffect, useState } from 'react';
import { Badge, Box, Button, Flex, Progress, Text } from '@chakra-ui/react';
import { Check, Sparkles, Trash2 } from 'lucide-react';
import {
	DocKnowledgeEntry,
	DocKnowledgeKind,
	DocRun,
	PromptDialog,
	useDocKnowledgeBuildMutation,
	useDocKnowledgeCheckedMutation,
	useDocKnowledgeDeleteMutation,
	useDocKnowledgeEntriesQuery,
	useDocKnowledgePlanQuery,
} from '@/components/library';
import { dateTime, Dropdown, EmptyState, ErrorState, FilterInput, Panel, TableSkeleton } from '@/components/library/cl';
import { toaster } from '@/components/ui/toaster';
import { Labelled } from '../../hades-ai/_components/shared';
import { DocLink, isBuilding, num, plural, said, whereOf } from './shared';

const LIMIT = 50;
const KINDS: Record<DocKnowledgeKind, string> = { article: 'Article', qa: 'Question', fact: 'Fact' };

const usd = (n: number) => (n < 0.01 ? 'under $0.01' : `$${n.toFixed(2)}`);
const between = (r: { low: number; high: number }) => (usd(r.low) === usd(r.high) ? usd(r.high) : r.low < 0.01 ? `up to ${usd(r.high)}` : `${usd(r.low)} to ${usd(r.high)}`);
const failed = (title: string, e: unknown) => toaster.create({ type: 'error', title, description: said(e, 'Something went wrong. Try again.') });

/** What it will cost and on which model, before anything is sent. */
const BuildDialog: FC<{ run: DocRun; onClose: () => void }> = ({ run, onClose }) => {
	const { data: plan, error } = useDocKnowledgePlanQuery(run._id, { refetchOnMountOrArgChange: true });
	const [build, { isLoading }] = useDocKnowledgeBuildMutation();
	const [picked, setPicked] = useState('');
	const model = picked || plan?.model || '';
	const cost = plan?.models.find(m => m.value === model)?.usd;
	const unsure = run.warnings.some(w => w.code === 'ocr_low_confidence');
	const empty = plan && !plan.parts;
	return (
		<PromptDialog
			open
			tone='default'
			icon={<Sparkles size={17} />}
			title={run.knowledge?.saved ? 'Build the knowledge again' : 'Build the knowledge base'}
			description={`Claude reads the text from this file and writes articles, questions with answers, and facts. The text is sent to Anthropic with the key under Hades → Config.${run.knowledge?.saved ? ' The new knowledge replaces what’s saved now, once it’s finished.' : ''}`}
			confirmLabel='Build'
			loading={isLoading}
			disabled={!plan?.hasKey || !plan.parts}
			aside={<DocLink section='knowledge' />}
			onClose={onClose}
			onConfirm={async () => {
				try {
					await build({ id: run._id, model }).unwrap();
					onClose();
				} catch (e) {
					failed('Couldn’t start', e);
				}
			}}>
			{error ? (
				<Text
					fontSize='sm'
					color='fg.error'>
					{said(error, 'The cost couldn’t be worked out. Close this and try again.')}
				</Text>
			) : (
				<>
					<Labelled label='Model'>
						<Dropdown
							value={model}
							onChange={setPicked}
							items={(plan?.models || []).map(m => ({ value: m.value, label: m.label }))}
							disabled={!plan}
						/>
					</Labelled>
					<Text
						fontSize='sm'
						role='status'>
						{!plan
							? 'Working out the cost…'
							: !plan.hasKey
								? 'There’s no Anthropic key yet. Add one under Hades → Config first.'
								: empty
									? 'There’s no text in this file to build from.'
									: `Estimated cost: ${cost ? between(cost) : '—'}, charged to your Anthropic account.`}
					</Text>
					{plan?.cut && <Text fontSize='sm'>This file is very long. Only its first {num(plan.chars)} characters will be used.</Text>}
					{unsure && !empty && (
						<Text
							fontSize='sm'
							color='fg.warning'>
							Parts of this scan were hard to read. Mistakes in the text can end up in the knowledge, so check it against the original.
						</Text>
					)}
				</>
			)}
		</PromptDialog>
	);
};

const Entry: FC<{ run: string; entry: DocKnowledgeEntry; onDelete: () => void }> = ({ run, entry, onDelete }) => {
	const [checked, { isLoading }] = useDocKnowledgeCheckedMutation();
	const where = [...new Set(entry.sources.map(s => whereOf(s) || s.heading.at(-1) || '').filter(Boolean))];
	return (
		<Box
			as='li'
			px={4}
			py={3}
			borderTopWidth='1px'
			borderColor='border.muted'>
			<Flex
				gap={3}
				align='flex-start'
				justify='space-between'>
				<Box minW={0}>
					<Flex
						gap={2}
						align='center'
						wrap='wrap'>
						<Badge size='sm'>{KINDS[entry.kind]}</Badge>
						<Text
							fontSize='sm'
							fontWeight='600'
							overflowWrap='anywhere'>
							{entry.title}
						</Text>
					</Flex>
					<Text
						mt={1}
						fontSize='sm'
						whiteSpace='pre-wrap'
						overflowWrap='anywhere'>
						{entry.content}
					</Text>
					{where.length > 0 && (
						<Text
							mt={1}
							fontSize='xs'
							color='fg.muted'>
							From {where.slice(0, 3).join(', ')}
							{where.length > 3 && ` and ${plural(where.length - 3, 'more place')}`}
						</Text>
					)}
					{entry.check.length > 0 && (
						<Flex
							mt={2}
							gap={2}
							align='center'
							wrap='wrap'>
							<Text
								fontSize='xs'
								color='fg.warning'
								overflowWrap='anywhere'>
								Not found in the file’s text: {entry.check.join(', ')}
							</Text>
							<Button
								size='xs'
								variant='outline'
								loading={isLoading}
								onClick={async () => {
									try {
										await checked({ id: run, entry: entry._id }).unwrap();
									} catch (e) {
										failed('Couldn’t save', e);
									}
								}}>
								<Check size={13} />
								It’s correct
							</Button>
						</Flex>
					)}
				</Box>
				<Button
					size='xs'
					variant='ghost'
					flexShrink={0}
					aria-label={`Delete “${entry.title}”`}
					onClick={onDelete}>
					<Trash2 size={13} />
				</Button>
			</Flex>
		</Box>
	);
};

const Entries: FC<{ run: DocRun }> = ({ run }) => {
	const k = run.knowledge!;
	const [page, setPage] = useState(1);
	const [show, setShow] = useState('');
	const [typed, setTyped] = useState('');
	const [q, setQ] = useState('');
	const [gone, setGone] = useState<DocKnowledgeEntry | null>(null);
	const [remove, { isLoading: removing }] = useDocKnowledgeDeleteMutation();
	useEffect(() => {
		const t = setTimeout(() => {
			setQ(typed.trim());
			setPage(1);
		}, 300);
		return () => clearTimeout(t);
	}, [typed]);
	const { data, error, refetch } = useDocKnowledgeEntriesQuery({
		id: run._id,
		version: k.finishedAt,
		page,
		limit: LIMIT,
		...(show === 'check' ? { check: '1' as const } : show ? { kind: show as DocKnowledgeKind } : {}),
		...(q && { q }),
	});
	const pages = Math.max(1, Math.ceil((data?.total || 0) / LIMIT));
	useEffect(() => {
		if (data && page > pages) setPage(pages);
	}, [data, page, pages]);
	const c = k.counts || { article: 0, qa: 0, fact: 0, check: 0 };
	return (
		<>
			<Flex
				gap={2}
				wrap='wrap'
				px={4}
				py={3}>
				<Box w='200px'>
					<Dropdown
						value={show}
						onChange={v => {
							setShow(v);
							setPage(1);
						}}
						items={[
							{ value: '', label: `All (${num(c.article + c.qa + c.fact)})` },
							{ value: 'article', label: `Articles (${num(c.article)})` },
							{ value: 'qa', label: `Questions (${num(c.qa)})` },
							{ value: 'fact', label: `Facts (${num(c.fact)})` },
							{ value: 'check', label: `To check (${num(c.check)})` },
						]}
					/>
				</Box>
				<FilterInput
					value={typed}
					onChange={setTyped}
					placeholder='Search the knowledge'
				/>
			</Flex>
			{error ? (
				<ErrorState
					message={said(error, 'The knowledge couldn’t be loaded.')}
					onRetry={refetch}
				/>
			) : !data ? (
				<TableSkeleton />
			) : !data.entries.length ? (
				<EmptyState
					title={show || q ? 'Nothing matches' : 'No knowledge was saved'}
					description={show || q ? 'Try another word or filter.' : 'Claude found nothing useful or readable in this text.'}
				/>
			) : (
				<Box
					as='ul'
					listStyleType='none'
					m={0}
					p={0}>
					{data.entries.map(e => (
						<Entry
							key={e._id}
							run={run._id}
							entry={e}
							onDelete={() => setGone(e)}
						/>
					))}
				</Box>
			)}
			{pages > 1 && (
				<Flex
					align='center'
					justify='flex-end'
					gap={2}
					px={4}
					py={3}
					borderTopWidth='1px'
					borderColor='border.muted'>
					<Text
						fontSize='xs'
						color='fg.muted'>
						Page {num(page)} of {num(pages)}
					</Text>
					<Button
						size='xs'
						variant='outline'
						disabled={page <= 1}
						onClick={() => setPage(page - 1)}>
						Previous
					</Button>
					<Button
						size='xs'
						variant='outline'
						disabled={page >= pages}
						onClick={() => setPage(page + 1)}>
						Next
					</Button>
				</Flex>
			)}
			<PromptDialog
				open={!!gone}
				title='Delete this entry?'
				description='It’s taken out of the saved knowledge. The file isn’t changed.'
				subject={gone?.title}
				loading={removing}
				onClose={() => setGone(null)}
				onConfirm={async () => {
					try {
						await remove({ id: run._id, entry: gone!._id }).unwrap();
					} catch (e) {
						failed('Couldn’t delete', e);
					}
					setGone(null);
				}}
			/>
		</>
	);
};

/** The knowledge base made from a file that has been read: the button, how it's going, and what was saved. */
const Knowledge: FC<{ run: DocRun }> = ({ run }) => {
	const [ask, setAsk] = useState(false);
	const k = run.knowledge;
	const building = isBuilding(run);
	const total = k?.counts ? k.counts.article + k.counts.qa + k.counts.fact : 0;
	return (
		<Panel
			flush
			title='Knowledge base'
			subtitle={
				k?.saved && k.finishedAt
					? `${plural(total, 'entry', 'entries')} saved ${dateTime(k.finishedAt)}${k.status === 'done' ? ` · ${k.modelName} · ${usd(k.usd)}` : ''}`
					: 'Articles, questions and facts written from this file'
			}
			actions={
				<>
					<DocLink section='knowledge' />
					<Button
						size='xs'
						variant={k?.saved ? 'outline' : 'solid'}
						disabled={building}
						onClick={() => setAsk(true)}>
						<Sparkles size={13} />
						{k?.saved ? 'Build again' : 'Build knowledge base'}
					</Button>
				</>
			}>
			{building && (
				<Flex
					direction='column'
					gap={2}
					px={4}
					py={4}
					role='status'>
					<Text fontSize='sm'>
						{k!.progress.of ? `Writing part ${num(Math.min(k!.progress.done + 1, k!.progress.of))} of ${num(k!.progress.of)}.` : 'Waiting for its turn.'} You can leave this page; it carries on.
					</Text>
					<Progress.Root
						size='xs'
						value={k!.progress.of ? (k!.progress.done / k!.progress.of) * 100 : null}>
						<Progress.Track>
							<Progress.Range />
						</Progress.Track>
					</Progress.Root>
				</Flex>
			)}
			{k?.status === 'failed' && (
				<Text
					fontSize='sm'
					color='fg.error'
					px={4}
					py={3}>
					{k.error || 'The knowledge couldn’t be built.'}
					{k.saved && ' What was saved before is still here.'}
				</Text>
			)}
			{k?.saved && (k.stale || k.notes.length > 0) && !building && (
				<Box
					px={4}
					pt={3}
					fontSize='sm'
					color='fg.warning'>
					{k.stale && <Text>The file was read again after this was built. Build it again to use the new text.</Text>}
					{k.notes.map(n => (
						<Text key={n}>{n}</Text>
					))}
				</Box>
			)}
			{k?.saved ? (
				<Entries run={run} />
			) : (
				!building &&
				k?.status !== 'failed' && (
					<EmptyState
						title='Nothing built yet'
						description='Build the knowledge base to turn this file’s text into answers a chatbot can use. You’ll see the cost first.'
					/>
				)
			)}
			{ask && (
				<BuildDialog
					run={run}
					onClose={() => setAsk(false)}
				/>
			)}
		</Panel>
	);
};

export default Knowledge;
