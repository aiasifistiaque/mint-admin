'use client';

import { FC, useState } from 'react';
import { Badge, Box, Button, Flex, Grid, Link, Progress, Tabs, Text } from '@chakra-ui/react';
import { ArrowLeft, Download, RefreshCw, Square, Trash2 } from 'lucide-react';
import {
	PromptDialog,
	useWebExtractionDeleteMutation,
	useWebExtractionExportMutation,
	useWebExtractionRerunMutation,
	useWebExtractionRunQuery,
	useWebExtractionStopMutation,
	WebExportFormat,
	WebFact,
	WebRun,
} from '@/components/library';
import { ConsoleTabs, dateTime, DetailSkeleton, EmptyState, ErrorState, Panel, StatusDot } from '@/components/library/cl';
import { toaster } from '@/components/ui/toaster';
import ChatTab from './ChatTab';
import Contents from './Contents';
import KnowledgeTab from './KnowledgeTab';
import PagesTable from './PagesTable';
import { DocLink, Fact, isBusy, isWriting, issueName, ISSUES, LEVELS, num, OptionFields, Options, plural, RunStatus, said, took } from './shared';

const failed = (title: string, e: unknown) => toaster.create({ type: 'error', title, description: said(e, 'Something went wrong. Try again.') });

const RerunDialog: FC<{ run: WebRun; onClose: () => void }> = ({ run, onClose }) => {
	const [rerun, { isLoading }] = useWebExtractionRerunMutation();
	const [options, setOptions] = useState<Options>(run.options);
	return (
		<PromptDialog
			open
			tone='default'
			icon={<RefreshCw size={17} />}
			title='Read this website again'
			description='The new reading replaces this one. What you selected and the knowledge base stay, and you’ll see which pages changed. If the website can’t be opened, this reading stays.'
			confirmLabel='Read again'
			loading={isLoading}
			aside={<DocLink section='again' />}
			onClose={onClose}
			onConfirm={async () => {
				try {
					await rerun({ id: run._id, ...options }).unwrap();
					onClose();
				} catch (e) {
					failed('Couldn’t read it again', e);
				}
			}}>
			<OptionFields
				value={options}
				onChange={setOptions}
			/>
		</PromptDialog>
	);
};

const EXPORTS: { format: WebExportFormat; label: string; hint: string }[] = [
	{ format: 'md', label: 'All text', hint: 'One Markdown file' },
	{ format: 'csv', label: 'Page list', hint: 'A spreadsheet with each page’s problems' },
	{ format: 'json', label: 'JSON', hint: 'Everything, for developers' },
];

const Exports: FC<{ run: WebRun }> = ({ run }) => {
	const [download] = useWebExtractionExportMutation();
	const [busy, setBusy] = useState('');
	return (
		<Panel
			title='Download'
			subtitle='Everything read from this website'
			actions={<DocLink section='download' />}>
			<Flex
				gap={4}
				wrap='wrap'>
				{EXPORTS.map(x => (
					<Box key={x.format}>
						<Button
							size='xs'
							variant='outline'
							loading={busy === x.format}
							disabled={!!busy}
							onClick={async () => {
								setBusy(x.format);
								try {
									await download({ id: run._id, name: new URL(run.origin || run.url).hostname, format: x.format }).unwrap();
								} catch (e) {
									failed('Couldn’t download', e);
								}
								setBusy('');
							}}>
							<Download size={13} />
							{x.label}
						</Button>
						<Text
							fontSize='11px'
							color='fg.muted'
							mt={1}>
							{x.hint}
						</Text>
					</Box>
				))}
			</Flex>
		</Panel>
	);
};

const Audit: FC<{ run: WebRun; go: (c: Record<string, string>) => void }> = ({ run, go }) => {
	const s = run.stats!;
	const site = run.site;
	const checks: { ok: boolean; text: string }[] = site
		? [
				{ ok: site.https, text: site.https ? 'Uses a secure connection (HTTPS)' : 'Doesn’t use a secure connection (HTTPS)' },
				{ ok: site.robots.found, text: site.robots.found ? 'Has a robots.txt file' : 'Has no robots.txt file' },
				{
					ok: site.sitemap.pages > 0,
					text: site.sitemap.pages ? `Has a sitemap listing ${plural(site.sitemap.pages, 'page')}${site.sitemap.capped ? ' or more' : ''}` : 'Has no sitemap that could be read',
				},
				...(site.sitemap.otherDomain ? [{ ok: false, text: `The sitemap lists pages of another website: ${site.sitemap.otherDomain}` }] : []),
				...site.sitemap.problems.map(text => ({ ok: false, text })),
			]
		: [];
	return (
		<Flex
			direction='column'
			gap={4}>
			<Panel
				flush
				title='Problems found'
				subtitle='Press one to see its pages'
				actions={<DocLink section='audit' />}>
				{!run.issues.length ? (
					<EmptyState
						title='No problems found'
						description={`${plural(s.pages, 'page')} read, and every check passed.`}
					/>
				) : (
					<Box
						as='ul'
						listStyleType='none'
						m={0}
						p={0}>
						{run.issues.map((i, n) => (
							<Box
								as='li'
								key={i.code}
								borderTopWidth={n ? '1px' : 0}
								borderColor='border.muted'>
								<Flex
									as='button'
									w='full'
									textAlign='start'
									align='flex-start'
									gap={4}
									px={4}
									py={3}
									cursor='pointer'
									_hover={{ bg: 'bg.subtle' }}
									onClick={() => {
										go({ show: '', issue: i.code });
										document.getElementById('all-pages')?.scrollIntoView({ behavior: 'smooth' });
									}}>
									<Box
										w='76px'
										flexShrink={0}
										pt='1px'>
										<StatusDot
											tone={LEVELS[i.level].tone}
											label={LEVELS[i.level].label}
										/>
									</Box>
									<Box
										flex={1}
										minW={0}>
										<Text
											fontSize='sm'
											fontWeight='500'>
											{issueName(i.code)}
										</Text>
										<Text
											fontSize='xs'
											color='fg.muted'>
											{ISSUES[i.code]?.help}
										</Text>
									</Box>
									<Text
										fontSize='sm'
										flexShrink={0}>
										{plural(i.pages, 'page')}
									</Text>
								</Flex>
							</Box>
						))}
					</Box>
				)}
			</Panel>
			{checks.length > 0 && (
				<Panel
					title='The whole website'
					actions={<DocLink section='audit' />}>
					<Flex
						direction='column'
						gap={2}>
						{checks.map(c => (
							<Flex
								key={c.text}
								align='baseline'
								gap={2}
								fontSize='sm'>
								<StatusDot
									tone={c.ok ? 'running' : 'pending'}
									label={c.ok ? 'OK' : 'Check'}
								/>
								{c.text}
							</Flex>
						))}
					</Flex>
				</Panel>
			)}
		</Flex>
	);
};

const Values: FC<{ label: string; items: WebFact[]; link?: boolean }> = ({ label, items, link }) =>
	items.length ? (
		<Box>
			<Text
				fontSize='xs'
				color='fg.muted'
				mb={1}>
				{label}
			</Text>
			<Flex
				direction='column'
				gap={1}>
				{items.map(f => (
					<Flex
						key={f.value}
						gap={3}
						fontSize='sm'
						justify='space-between'>
						<Box
							minW={0}
							overflowWrap='anywhere'>
							{link && /^https?:/.test(f.value) ? (
								<Link
									href={f.value}
									target='_blank'
									rel='noopener noreferrer nofollow'>
									{f.value.replace(/^https?:\/\/(www\.)?/, '')}
								</Link>
							) : (
								f.value
							)}
						</Box>
						<Text
							fontSize='xs'
							color='fg.muted'
							flexShrink={0}>
							{plural(f.pages, 'page')}
						</Text>
					</Flex>
				))}
			</Flex>
		</Box>
	) : null;

const Details: FC<{ run: WebRun }> = ({ run }) => {
	const f = run.facts;
	const none = !f || ![f.emails, f.phones, f.social, f.addresses, f.hours].some(x => x.length);
	return (
		<Panel
			title='Site details'
			subtitle='Contact details found on the pages, and on how many'
			actions={<DocLink section='details' />}>
			<Flex
				direction='column'
				gap={5}
				maxW='640px'>
				{f?.title && <Fact label='Title'>{f.title}</Fact>}
				{f?.description && <Fact label='Description'>{f.description}</Fact>}
				{none ? (
					<Text
						fontSize='sm'
						color='fg.muted'>
						No email, phone number, address or social link was found.
					</Text>
				) : (
					<>
						<Values
							label='Email'
							items={f!.emails}
						/>
						<Values
							label='Phone'
							items={f!.phones}
						/>
						<Values
							label='Address'
							items={f!.addresses}
						/>
						<Values
							label='Opening hours'
							items={f!.hours}
						/>
						<Values
							label='Social links'
							items={f!.social}
							link
						/>
					</>
				)}
				{f && (
					<Values
						label='Languages'
						items={f.languages}
					/>
				)}
			</Flex>
		</Panel>
	);
};

const STAGES: Record<string, string> = { start: 'Opening the website', pages: 'Reading pages', files: 'Reading linked files', finish: 'Checking the pages', done: 'Checking the pages' };

const Reading: FC<{ run: WebRun }> = ({ run }) => {
	const p = run.progress;
	const files = run.stage === 'files';
	const of = files ? p.filesFound : Math.min(p.found, run.options.maxPages);
	const did = files ? p.files : p.read;
	return (
		<Flex
			direction='column'
			gap={2}
			role='status'>
			<Text fontSize='sm'>
				{run.stopping ? 'Stopping. What was read is kept.' : run.status === 'queued' && !p.read ? 'Waiting for its turn.' : `${STAGES[run.stage] || 'Reading'}${of ? `: ${num(did)} read, ${num(files ? p.filesFound : p.found)} found so far` : ''}.`}{' '}
				{!run.stopping && 'You can leave this page; it carries on.'}
			</Text>
			<Progress.Root
				size='xs'
				value={of && (files || run.stage === 'pages') ? Math.min(100, (did / of) * 100) : null}>
				<Progress.Track>
					<Progress.Range />
				</Progress.Track>
			</Progress.Root>
			{p.current && !run.stopping && (
				<Text
					fontSize='xs'
					color='fg.muted'
					truncate>
					{p.current}
				</Text>
			)}
			{run.slow && (
				<Text
					fontSize='xs'
					color='fg.muted'>
					This website asked to be read slowly, so it takes longer.
				</Text>
			)}
		</Flex>
	);
};

type Props = { id: string; tab: string; show: string; issue: string; open: string; of: string; go: (c: Record<string, string>) => void; onBack: () => void };

/** One website: how it's going while it is read, then its contents, knowledge base, a chat to try it, audit and details. */
const SiteView: FC<Props> = ({ id, tab, show, issue, open, of, go, onBack }) => {
	const [removed, setRemoved] = useState(false);
	const [busy, setBusy] = useState(true);
	const { currentData: run, error, refetch } = useWebExtractionRunQuery(id, { pollingInterval: busy ? 2000 : 0, refetchOnMountOrArgChange: true, skip: removed });
	const [stop, { isLoading: stopping }] = useWebExtractionStopMutation();
	const [remove, { isLoading: removing }] = useWebExtractionDeleteMutation();
	const [ask, setAsk] = useState<'rerun' | 'delete' | null>(null);

	const nowBusy = run ? isBusy(run) || isWriting(run) : !error;
	if (nowBusy !== busy) setBusy(nowBusy);

	const back = (
		<Button
			size='xs'
			variant='ghost'
			alignSelf='flex-start'
			ms={-2}
			onClick={onBack}>
			<ArrowLeft size={14} />
			All websites
		</Button>
	);

	if (!run)
		return (
			<>
				{back}
				<Panel>
					{error ? (
						<ErrorState
							message={said(error, 'This website couldn’t be loaded.')}
							onRetry={refetch}
						/>
					) : (
						<DetailSkeleton />
					)}
				</Panel>
			</>
		);

	const s = run.stats;
	const reading = isBusy(run);
	// Audit and Pages were tabs of their own before: their links still open the audit.
	const shownTab = ['audit', 'pages'].includes(tab) ? 'seo' : ['contents', 'knowledge', 'chat', 'seo', 'details', 'download'].includes(tab) ? tab : 'contents';
	const c = run.knowledge?.counts;
	const entries = c ? c.article + c.qa + c.fact : 0;
	return (
		<>
			{back}
			<Panel
				title={run.name}
				subtitle={
					<>
						<Link
							href={run.origin || run.url}
							target='_blank'
							rel='noopener noreferrer nofollow'>
							{(run.origin || run.url).replace(/^https?:\/\//, '')}
						</Link>
						{` · Added ${dateTime(run.createdAt)}`}
					</>
				}
				actions={
					<>
						{reading ? (
							<Button
								size='xs'
								variant='outline'
								loading={stopping}
								disabled={run.stopping}
								onClick={async () => {
									try {
										await stop(id).unwrap();
									} catch (e) {
										failed('Couldn’t stop', e);
									}
								}}>
								<Square size={12} />
								{run.stopping ? 'Stopping' : 'Stop'}
							</Button>
						) : (
							<Button
								size='xs'
								variant='outline'
								disabled={isWriting(run)}
								title={isWriting(run) ? 'Its knowledge base is being written' : undefined}
								onClick={() => setAsk('rerun')}>
								<RefreshCw size={13} />
								Read again
							</Button>
						)}
						<Button
							size='xs'
							variant='outline'
							onClick={() => setAsk('delete')}>
							<Trash2 size={13} />
							Delete
						</Button>
					</>
				}>
				{reading ? (
					<Reading run={run} />
				) : run.status === 'failed' ? (
					<Text
						fontSize='sm'
						color='fg.error'>
						{run.error || 'This website couldn’t be read.'}
					</Text>
				) : (
					<Flex
						direction='column'
						gap={3}>
						<Grid
							templateColumns='repeat(auto-fit, minmax(100px, 1fr))'
							gap={4}>
							<Fact label='Status'>
								<RunStatus run={run} />
							</Fact>
							<Fact label='Pages read'>{num(s?.pages)}</Fact>
							<Fact label='Broken'>{num((s?.broken || 0) + (s?.unreachable || 0))}</Fact>
							<Fact label='Files read'>
								{num(s?.files)}
								{!!s && s.filesFound > s.files && ` of ${num(s.filesFound)}`}
							</Fact>
							<Fact label='Words'>{num(s?.words)}</Fact>
							<Fact label='Answers in'>{took(s?.ms)}</Fact>
							<Fact label='Took'>{took(run.ms)}</Fact>
						</Grid>
						{run.error && (
							<Text
								fontSize='sm'
								color='fg.warning'>
								{run.error} The last reading is still here.
							</Text>
						)}
						{run.notes.map(n => (
							<Text
								key={n}
								fontSize='xs'
								color='fg.muted'>
								{n}
							</Text>
						))}
					</Flex>
				)}
			</Panel>

			{run.status === 'done' && s && (
				<ConsoleTabs
					value={shownTab}
					onChange={v => go({ tab: v, show: '', issue: '', open: '', of: '' })}
					tabs={[
						{ value: 'contents', label: 'Contents' },
						{
							value: 'knowledge',
							label: (
								<>
									Knowledge base
									{entries > 0 && (
										<Badge
											size='xs'
											variant='subtle'>
											{num(entries)}
										</Badge>
									)}
								</>
							),
						},
						{ value: 'chat', label: 'Chat' },
						{ value: 'seo', label: 'SEO audit' },
						{ value: 'details', label: 'Site details' },
						{ value: 'download', label: 'Download' },
					]}>
					<Tabs.Content
						value='contents'
						p={0}>
						<Contents
							run={run}
							open={open}
							go={go}
						/>
					</Tabs.Content>
					<Tabs.Content
						value='knowledge'
						p={0}>
						<KnowledgeTab
							run={run}
							of={of}
							go={go}
						/>
					</Tabs.Content>
					<Tabs.Content
						value='chat'
						p={0}>
						<ChatTab
							run={run}
							go={go}
						/>
					</Tabs.Content>
					<Tabs.Content
						value='seo'
						p={0}>
						<Audit
							run={run}
							go={go}
						/>
						<Box
							id='all-pages'
							mt={4}
							scrollMarginTop='80px'>
							<PagesTable
								key={run.finishedAt}
								run={run}
								show={show}
								issue={issue}
								go={go}
							/>
						</Box>
					</Tabs.Content>
					<Tabs.Content
						value='details'
						p={0}>
						<Details run={run} />
					</Tabs.Content>
					<Tabs.Content
						value='download'
						p={0}>
						<Exports run={run} />
					</Tabs.Content>
				</ConsoleTabs>
			)}

			{ask === 'rerun' && (
				<RerunDialog
					run={run}
					onClose={() => setAsk(null)}
				/>
			)}
			<PromptDialog
				open={ask === 'delete'}
				title='Delete this website?'
				description='Everything read from it, its knowledge base and its audit are deleted here. The website itself isn’t touched. This can’t be undone.'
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
						failed('Couldn’t delete', e);
					}
				}}
			/>
		</>
	);
};

export default SiteView;
