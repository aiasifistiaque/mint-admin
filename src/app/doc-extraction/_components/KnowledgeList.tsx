'use client';

import { FC, ReactNode, useEffect, useState } from 'react';
import { Badge, Box, Button, Flex, Text } from '@chakra-ui/react';
import { Check, Trash2 } from 'lucide-react';
import { DocKnowledgeEntry, DocKnowledgeKind, PromptDialog } from '@/components/library';
import { Dropdown, EmptyState, ErrorState, FilterInput, TableSkeleton } from '@/components/library/cl';
import { toaster } from '@/components/ui/toaster';
import { Labelled } from '../../hades-ai/_components/shared';
import { num, said } from './shared';

/** A knowledge base's entries and its cost: shared by Document extraction and Web extraction. */

const LIMIT = 50;
const KINDS: Record<DocKnowledgeKind, string> = { article: 'Article', qa: 'Question', fact: 'Fact' };
type Counts = { article: number; qa: number; fact: number; check: number };
export type ListedEntry = DocKnowledgeEntry & { page?: string; url?: string; pageTitle?: string };
type Query = { id: string; version?: string; page: number; limit: number; kind?: DocKnowledgeKind; check?: '1'; q?: string; of?: string };
type Change = () => readonly [(arg: { id: string; entry: string }) => { unwrap: () => Promise<unknown> }, { isLoading: boolean }];
/** The page's own API hooks. Keep the object outside the component, so they never change. */
export type KnowledgeHooks = {
	useEntries: (q: Query) => { data?: { entries: ListedEntry[]; total: number }; error?: unknown; refetch: () => unknown };
	useChecked: Change;
	useRemove: Change;
};

export const usd = (n: number) => (n < 0.01 ? 'under $0.01' : `$${n.toFixed(2)}`);
export const between = (r: { low: number; high: number }) => (usd(r.low) === usd(r.high) ? usd(r.high) : r.low < 0.01 ? `up to ${usd(r.high)}` : `${usd(r.low)} to ${usd(r.high)}`);
export const failed = (title: string, e: unknown) => toaster.create({ type: 'error', title, description: said(e, 'Something went wrong. Try again.') });

type Plan = { hasKey: boolean; models: { value: string; label: string; usd: { low: number; high: number } }[] };
/** Which model writes, and what it's likely to cost. `empty` says why there's nothing to pay for. */
export const ModelCost: FC<{ plan?: Plan; model: string; onPick: (v: string) => void; empty?: string }> = ({ plan, model, onPick, empty }) => {
	const cost = plan?.models.find(m => m.value === model)?.usd;
	return (
		<>
			<Labelled label='Model'>
				<Dropdown
					value={model}
					onChange={onPick}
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
						: empty || `Estimated cost: ${cost ? between(cost) : '—'}, charged to your Anthropic account.`}
			</Text>
		</>
	);
};

const Entry: FC<{ id: string; entry: ListedEntry; hooks: KnowledgeHooks; where: ReactNode; source: string; onDelete: () => void }> = ({ id, entry, hooks, where, source, onDelete }) => {
	const [checked, { isLoading }] = hooks.useChecked();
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
					{where && (
						<Box
							mt={1}
							fontSize='xs'
							color='fg.muted'
							overflowWrap='anywhere'>
							{where}
						</Box>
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
								Not found in the {source}’s text: {entry.check.join(', ')}
							</Text>
							<Button
								size='xs'
								variant='outline'
								loading={isLoading}
								onClick={async () => {
									try {
										await checked({ id, entry: entry._id }).unwrap();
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

type EntriesProps = {
	id: string;
	/** Changes when a build finishes, so its entries are fetched afresh. */
	version?: string;
	counts: Counts | null;
	hooks: KnowledgeHooks;
	/** Where an entry came from, under its text. */
	where: (e: ListedEntry) => ReactNode;
	/** What it was written from: "file", "page". */
	source: string;
	/** Only this page's entries. */
	of?: string;
	filters?: ReactNode;
};

/** The saved entries: filter, search, mark as checked, delete. The same for a document and a website. */
const KnowledgeEntries: FC<EntriesProps> = ({ id, version, counts, hooks, where, source, of, filters }) => {
	const [page, setPage] = useState(1);
	const [show, setShow] = useState('');
	const [typed, setTyped] = useState('');
	const [q, setQ] = useState('');
	const [gone, setGone] = useState<ListedEntry | null>(null);
	const [remove, { isLoading: removing }] = hooks.useRemove();
	useEffect(() => {
		const t = setTimeout(() => {
			setQ(typed.trim());
			setPage(1);
		}, 300);
		return () => clearTimeout(t);
	}, [typed]);
	useEffect(() => setPage(1), [of]);
	const { data, error, refetch } = hooks.useEntries({
		id,
		version,
		page,
		limit: LIMIT,
		...(show === 'check' ? { check: '1' as const } : show ? { kind: show as DocKnowledgeKind } : {}),
		...(q && { q }),
		...(of && { of }),
	});
	const pages = Math.max(1, Math.ceil((data?.total || 0) / LIMIT));
	useEffect(() => {
		if (data && page > pages) setPage(pages);
	}, [data, page, pages]);
	const c = counts || { article: 0, qa: 0, fact: 0, check: 0 };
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
				{filters}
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
					title={show || q || of ? 'Nothing matches' : 'No knowledge was saved'}
					description={show || q || of ? 'Try another word or filter.' : 'Claude found nothing useful or readable in this text.'}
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
							id={id}
							entry={e}
							hooks={hooks}
							where={where(e)}
							source={source}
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
				description='It’s taken out of the saved knowledge. The original isn’t changed.'
				subject={gone?.title}
				loading={removing}
				onClose={() => setGone(null)}
				onConfirm={async () => {
					try {
						await remove({ id, entry: gone!._id }).unwrap();
					} catch (e) {
						failed('Couldn’t delete', e);
					}
					setGone(null);
				}}
			/>
		</>
	);
};

export default KnowledgeEntries;
