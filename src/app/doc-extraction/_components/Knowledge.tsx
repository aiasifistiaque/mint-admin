'use client';

import { FC, useState } from 'react';
import { Box, Button, Flex, Progress, Text } from '@chakra-ui/react';
import { Sparkles } from 'lucide-react';
import {
	DocRun,
	PromptDialog,
	useDocKnowledgeBuildMutation,
	useDocKnowledgeCheckedMutation,
	useDocKnowledgeDeleteMutation,
	useDocKnowledgeEntriesQuery,
	useDocKnowledgePlanQuery,
} from '@/components/library';
import { dateTime, EmptyState, Panel } from '@/components/library/cl';
import KnowledgeEntries, { failed, KnowledgeHooks, ListedEntry, ModelCost, usd } from './KnowledgeList';
import { DocLink, isBuilding, num, plural, said, whereOf } from './shared';

const HOOKS: KnowledgeHooks = { useEntries: useDocKnowledgeEntriesQuery, useChecked: useDocKnowledgeCheckedMutation, useRemove: useDocKnowledgeDeleteMutation };
const whereIn = (e: ListedEntry) => {
	const where = [...new Set(e.sources.map(x => whereOf(x) || x.heading.at(-1) || '').filter(Boolean))];
	return where.length ? `From ${where.slice(0, 3).join(', ')}${where.length > 3 ? ` and ${plural(where.length - 3, 'more place')}` : ''}` : null;
};

/** What it will cost and on which model, before anything is sent. */
const BuildDialog: FC<{ run: DocRun; onClose: () => void }> = ({ run, onClose }) => {
	const { data: plan, error } = useDocKnowledgePlanQuery(run._id, { refetchOnMountOrArgChange: true });
	const [build, { isLoading }] = useDocKnowledgeBuildMutation();
	const [picked, setPicked] = useState('');
	const model = picked || plan?.model || '';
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
					<ModelCost
						plan={plan}
						model={model}
						onPick={setPicked}
						empty={empty ? 'There’s no text in this file to build from.' : ''}
					/>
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
				<KnowledgeEntries
					id={run._id}
					version={k.finishedAt}
					counts={k.counts}
					hooks={HOOKS}
					where={whereIn}
					source='file'
				/>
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
