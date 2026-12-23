'use client';

import { FC, useState } from 'react';
import { Box, Button, Flex, Link, Progress, Text } from '@chakra-ui/react';
import { RefreshCw, Square, X } from 'lucide-react';
import {
	useWebContentsQuery,
	useWebKnowledgeCheckedMutation,
	useWebKnowledgeDeleteMutation,
	useWebKnowledgeEntriesQuery,
	useWebKnowledgeStopMutation,
	WebRun,
} from '@/components/library';
import { dateTime, EmptyState, Panel } from '@/components/library/cl';
import KnowledgeEntries, { failed, KnowledgeHooks, ListedEntry, usd } from '../../doc-extraction/_components/KnowledgeList';
import GenerateDialog from './GenerateDialog';
import { DocLink, isWriting, num, plural, shortUrl } from './shared';

const HOOKS: KnowledgeHooks = { useEntries: useWebKnowledgeEntriesQuery, useChecked: useWebKnowledgeCheckedMutation, useRemove: useWebKnowledgeDeleteMutation };

/** What was written from the selected pages, and how writing it is going. */
const KnowledgeTab: FC<{ run: WebRun; of: string; go: (c: Record<string, string>) => void }> = ({ run, of, go }) => {
	const k = run.knowledge;
	const writing = isWriting(run);
	const total = k?.counts ? k.counts.article + k.counts.qa + k.counts.fact : 0;
	const [ask, setAsk] = useState<'update' | 'again' | null>(null);
	const [stop, { isLoading: stopping }] = useWebKnowledgeStopMutation();
	const { data } = useWebContentsQuery({ id: run._id, version: `${run.finishedAt}|${k?.finishedAt || ''}|${k?.status || ''}`, page: 1, limit: 1 });
	const s = data?.summary;
	const todo = s ? s.new + s.changed + s.out : 0;
	const where = (e: ListedEntry) => {
		const heading = e.sources[0]?.heading.at(-1);
		return (
			<>
				From{' '}
				<Link
					href={e.url}
					target='_blank'
					rel='noopener noreferrer nofollow'
					variant='underline'>
					{e.pageTitle || shortUrl(e.url || '', run.origin)}
				</Link>
				{heading && e.page !== '#shared' && heading !== e.pageTitle && ` › ${heading}`}
			</>
		);
	};
	return (
		<Panel
			flush
			title='Knowledge base'
			subtitle={k?.counts && k.finishedAt ? `${plural(total, 'entry', 'entries')}, last written ${dateTime(k.finishedAt)}${k.status === 'done' && k.usd ? ` · ${k.modelName} · ${usd(k.usd)}` : ''}` : 'Articles, questions and facts written from the pages you select'}
			actions={
				<>
					<DocLink section='knowledge' />
					{!!k?.counts && !!s?.pages && !writing && (
						<Button
							size='xs'
							variant='outline'
							onClick={() => setAsk('again')}>
							<RefreshCw size={13} />
							Write all again
						</Button>
					)}
				</>
			}>
			{writing && (
				<Flex
					direction='column'
					gap={2}
					px={4}
					py={4}
					role='status'>
					<Flex
						gap={3}
						align='center'
						justify='space-between'>
						<Text fontSize='sm'>
							{k!.progress.of
								? `Writing from ${plural(k!.writing, 'page')}: part ${num(Math.min(k!.progress.done + 1, k!.progress.of))} of ${num(k!.progress.of)}.`
								: 'Waiting for its turn.'}{' '}
							You can leave this page; it carries on.
						</Text>
						<Button
							size='xs'
							variant='outline'
							flexShrink={0}
							loading={stopping}
							onClick={async () => {
								try {
									await stop(run._id).unwrap();
								} catch (e) {
									failed('Couldn’t stop', e);
								}
							}}>
							<Square size={12} />
							Stop
						</Button>
					</Flex>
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
					{k.error || 'The knowledge base couldn’t be written.'}
				</Text>
			)}
			{!writing && !!k?.notes.length && (
				<Box
					px={4}
					pt={3}
					fontSize='sm'
					color='fg.warning'>
					{k.notes.map(n => (
						<Text key={n}>{n}</Text>
					))}
				</Box>
			)}
			{!writing && todo > 0 && (
				<Flex
					px={4}
					py={3}
					gap={3}
					align='center'
					justify='space-between'
					wrap='wrap'
					borderBottomWidth={total ? '1px' : 0}
					borderColor='border.muted'>
					<Text fontSize='sm'>
						{[s!.new && `${plural(s!.new, 'selected page')} not written yet`, s!.changed && `${plural(s!.changed, 'page')} changed on the website`, s!.out && `${plural(s!.out, 'page')} to take out`]
							.filter(Boolean)
							.join(', ')}
						.
					</Text>
					<Button
						size='xs'
						onClick={() => setAsk('update')}>
						{k?.counts ? 'Update knowledge base' : 'Generate knowledge base'}
					</Button>
				</Flex>
			)}
			{total > 0 ? (
				<KnowledgeEntries
					id={run._id}
					version={k!.finishedAt}
					counts={k!.counts}
					hooks={HOOKS}
					where={where}
					source='page'
					of={of}
					filters={
						of && (
							<Button
								size='sm'
								variant='outline'
								maxW='100%'
								onClick={() => go({ of: '' })}>
								<Text truncate>Only from {of === '#shared' ? 'text on many pages' : of}</Text>
								<X size={13} />
							</Button>
						)
					}
				/>
			) : (
				!writing &&
				!todo && (
					<EmptyState
						title={k?.counts ? 'The knowledge base is empty' : 'Nothing written yet'}
						description='Select pages under Contents, then generate the knowledge base from them. You’ll see the cost first.'
						action={
							<Button
								size='sm'
								variant='outline'
								onClick={() => go({ tab: 'contents' })}>
								Go to Contents
							</Button>
						}
					/>
				)
			)}
			{ask && (
				<GenerateDialog
					run={run}
					again={ask === 'again'}
					onClose={() => setAsk(null)}
				/>
			)}
		</Panel>
	);
};

export default KnowledgeTab;
