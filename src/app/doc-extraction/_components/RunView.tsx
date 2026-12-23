'use client';

import { FC, useState } from 'react';
import { Box, Button, Flex, Grid, Progress, Text } from '@chakra-ui/react';
import { ArrowLeft, Download, RefreshCw, Trash2 } from 'lucide-react';
import {
	DocDiff,
	DocOcr,
	DocRun,
	PromptDialog,
	useDocExtractionDeleteMutation,
	useDocExtractionFileMutation,
	useDocExtractionRerunMutation,
	useDocExtractionResultQuery,
	useDocExtractionRunQuery,
} from '@/components/library';
import { bytes, dateTime, DetailSkeleton, Dropdown, ErrorState, Panel } from '@/components/library/cl';
import { toaster } from '@/components/ui/toaster';
import { Labelled } from '../../hades-ai/_components/shared';
import Knowledge from './Knowledge';
import Result from './Result';
import { DocLink, isBuilding, isBusy, LANG_ITEMS, num, OCR_ITEMS, plural, RunStatus, said, took, typeName } from './shared';

const STAT_NAMES: Record<string, string> = { chars: 'Characters', words: 'Words', blocks: 'Blocks', tables: 'Tables', rows: 'Table rows', ocrPages: 'OCR pages' };

/** `ocr_skipped` → “OCR skipped”. */
const warningName = (code: string) => {
	const words = code.replace(/_/g, ' ').replace(/\bocr\b/, 'OCR');
	return words[0].toUpperCase() + words.slice(1);
};

const Fact: FC<{ label: string; value: string }> = ({ label, value }) => (
	<Box>
		<Text
			fontSize='xs'
			color='fg.muted'>
			{label}
		</Text>
		<Text
			fontSize='sm'
			fontWeight='500'>
			{value}
		</Text>
	</Box>
);

/** What reading it again changed. */
const Changes: FC<{ diff: DocDiff }> = ({ diff }) => {
	const changed = diff.stats.filter(s => s.change);
	const { added, removed } = diff.warnings;
	return (
		<Panel
			title='Compared with last time'
			subtitle={diff.engine.before === diff.engine.after ? undefined : `Engine ${diff.engine.before} → ${diff.engine.after}`}
			actions={<DocLink section='rerun' />}>
			{!changed.length && !added.length && !removed.length ? (
				<Text fontSize='sm'>The counts and warnings are the same as before.</Text>
			) : (
				<Flex
					direction='column'
					gap={1}
					fontSize='sm'>
					{changed.map(s => (
						<Box key={s.key}>
							{STAT_NAMES[s.key] || s.key}: {num(s.before)} → {num(s.after)} ({s.change > 0 ? '+' : '−'}
							{num(Math.abs(s.change))})
						</Box>
					))}
					{added.length > 0 && <Box>New warnings: {added.map(warningName).join(', ')}</Box>}
					{removed.length > 0 && <Box>Warnings gone: {removed.map(warningName).join(', ')}</Box>}
				</Flex>
			)}
		</Panel>
	);
};

const RerunDialog: FC<{ run: DocRun; onClose: () => void }> = ({ run, onClose }) => {
	const [rerun, { isLoading }] = useDocExtractionRerunMutation();
	const [ocr, setOcr] = useState<DocOcr>(run.options?.ocr || 'auto');
	const [langs, setLangs] = useState(run.options?.langs || 'eng+ben');
	return (
		<PromptDialog
			open
			tone='default'
			icon={<RefreshCw size={17} />}
			title='Read this file again'
			description='The new result replaces this one. You’ll see what changed.'
			confirmLabel='Read again'
			loading={isLoading}
			aside={<DocLink section='rerun' />}
			onClose={onClose}
			onConfirm={async () => {
				try {
					await rerun({ id: run._id, ocr, langs }).unwrap();
					onClose();
				} catch (e) {
					toaster.create({ type: 'error', title: 'Couldn’t read it again', description: said(e, 'Something went wrong. Try again.') });
				}
			}}>
			<Labelled label='Use OCR'>
				<Dropdown
					value={ocr}
					onChange={v => setOcr(v as DocOcr)}
					items={OCR_ITEMS}
				/>
			</Labelled>
			<Labelled label='Language in scans'>
				<Dropdown
					value={langs}
					onChange={setLangs}
					items={LANG_ITEMS}
					disabled={ocr === 'off'}
				/>
			</Labelled>
		</PromptDialog>
	);
};

const Finished: FC<{ run: DocRun }> = ({ run }) => {
	const { currentData: result, error, refetch } = useDocExtractionResultQuery({ id: run._id, version: run.finishedAt });
	if (result)
		return (
			<Result
				key={run.finishedAt}
				result={result}
			/>
		);
	return (
		<Panel>
			{error ? (
				<ErrorState
					message={said(error, 'The result couldn’t be loaded.')}
					onRetry={refetch}
				/>
			) : (
				<DetailSkeleton />
			)}
		</Panel>
	);
};

/** One file: how it's going while it is read, then its numbers and the result. */
const RunView: FC<{ id: string; onBack: () => void }> = ({ id, onBack }) => {
	const [removed, setRemoved] = useState(false);
	const [busy, setBusy] = useState(true);
	const { currentData: run, error, refetch } = useDocExtractionRunQuery(id, {
		pollingInterval: busy ? 1500 : 0,
		refetchOnMountOrArgChange: true,
		skip: removed,
	});
	const [remove, { isLoading: removing }] = useDocExtractionDeleteMutation();
	const [download, { isLoading: downloading }] = useDocExtractionFileMutation();
	const [ask, setAsk] = useState<'rerun' | 'delete' | null>(null);

	const nowBusy = run ? isBusy(run) || isBuilding(run) : !error;
	if (nowBusy !== busy) setBusy(nowBusy);

	const back = (
		<Button
			size='xs'
			variant='ghost'
			alignSelf='flex-start'
			ms={-2}
			onClick={onBack}>
			<ArrowLeft size={14} />
			All files
		</Button>
	);

	if (!run)
		return (
			<>
				{back}
				<Panel>
					{error ? (
						<ErrorState
							message={said(error, 'This file couldn’t be loaded.')}
							onRetry={refetch}
						/>
					) : (
						<DetailSkeleton />
					)}
				</Panel>
			</>
		);

	const s = run.stats;
	const p = run.progress;
	return (
		<>
			{back}
			<Panel
				title={run.name}
				subtitle={`${typeName(run.type)} · ${bytes(run.bytes)} · Uploaded ${dateTime(run.createdAt)}`}
				actions={
					<>
						<Button
							size='xs'
							variant='outline'
							loading={downloading}
							onClick={async () => {
								try {
									await download({ id, name: run.name }).unwrap();
								} catch (e) {
									toaster.create({ type: 'error', title: 'Couldn’t download', description: said(e, 'Something went wrong. Try again.') });
								}
							}}>
							<Download size={13} />
							Original file
						</Button>
						<Button
							size='xs'
							variant='outline'
							disabled={isBusy(run) || isBuilding(run)}
							onClick={() => setAsk('rerun')}>
							<RefreshCw size={13} />
							Read again
						</Button>
						<Button
							size='xs'
							variant='outline'
							disabled={run.status === 'running'}
							onClick={() => setAsk('delete')}>
							<Trash2 size={13} />
							Delete
						</Button>
					</>
				}>
				{isBusy(run) ? (
					<Flex
						direction='column'
						gap={2}
						role='status'>
						<Text fontSize='sm'>
							{run.status === 'queued' ? 'Waiting for its turn.' : p?.of ? `Reading page ${num(p.done)} of ${num(p.of)}.` : 'Reading the file.'} Scans take a few seconds a page. You can leave this page; it carries on.
						</Text>
						<Progress.Root
							size='xs'
							value={run.status === 'running' && p?.of ? (p.done / p.of) * 100 : null}>
							<Progress.Track>
								<Progress.Range />
							</Progress.Track>
						</Progress.Root>
					</Flex>
				) : run.status === 'failed' ? (
					<Text
						fontSize='sm'
						color='fg.error'>
						{run.error || 'This file couldn’t be read.'}
					</Text>
				) : (
					<Flex
						direction='column'
						gap={3}>
						<Grid
							templateColumns='repeat(auto-fit, minmax(110px, 1fr))'
							gap={4}>
							<Box>
								<Text
									fontSize='xs'
									color='fg.muted'
									mb={1}>
									Status
								</Text>
								<RunStatus run={run} />
							</Box>
							<Fact
								label='Words'
								value={num(s?.words)}
							/>
							<Fact
								label='Tables'
								value={num(s?.tables)}
							/>
							<Fact
								label='Read with OCR'
								value={plural(s?.ocrPages || 0, 'page')}
							/>
							<Fact
								label='Warnings'
								value={num(run.warnings.length)}
							/>
							<Fact
								label='Time'
								value={took(run.ms)}
							/>
						</Grid>
						{run.stale && (
							<Text
								fontSize='xs'
								color='fg.muted'>
								This was read by an older version of the engine. Read it again to use today’s.
							</Text>
						)}
					</Flex>
				)}
			</Panel>
			{run.diff && <Changes diff={run.diff} />}
			{run.status === 'done' && <Knowledge run={run} />}
			{run.status === 'done' && <Finished run={run} />}

			{ask === 'rerun' && (
				<RerunDialog
					run={run}
					onClose={() => setAsk(null)}
				/>
			)}
			<PromptDialog
				open={ask === 'delete'}
				title='Delete this file?'
				description='The file, everything read from it and its knowledge are deleted. This can’t be undone.'
				subject={run.name}
				loading={removing}
				onClose={() => setAsk(null)}
				onConfirm={async () => {
					try {
						// Stop asking for the run first, or the refresh after the delete would look it up again.
						setRemoved(true);
						await remove(id).unwrap();
						onBack();
					} catch (e) {
						setRemoved(false);
						setAsk(null);
						toaster.create({ type: 'error', title: 'Couldn’t delete', description: said(e, 'Something went wrong. Try again.') });
					}
				}}
			/>
		</>
	);
};

export default RunView;
