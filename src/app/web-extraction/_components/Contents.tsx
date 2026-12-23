'use client';

import { FC, ReactNode, useEffect, useRef, useState } from 'react';
import { Badge, Box, Button, Checkbox, Flex, Grid, Link, Text } from '@chakra-ui/react';
import { ArrowLeft, ChevronDown, ChevronRight, ExternalLink } from 'lucide-react';
import { useWebContentQuery, useWebContentsQuery, WebContentsQuery, WebFolder, WebItem, WebPick, WebRun, WebTick } from '@/components/library';
import { DetailSkeleton, Dropdown, EmptyState, ErrorState, FilterInput, Panel, TableSkeleton } from '@/components/library/cl';
import { BlockView, More } from '../../doc-extraction/_components/Result';
import SelectionBar from './SelectionBar';
import { DocLink, num, Pager, plural, said, shortUrl } from './shared';
import { usePick } from './usePick';

/** The pages of a website and what's written on them, to tick what goes in the knowledge base (WX-05, WX-06). */

const LIMIT = 50;
const SECTIONS = 40;
type Go = (c: Record<string, string>) => void;

const Tick: FC<{ value: WebTick; disabled?: boolean; label: string; onChange: (on: boolean) => void; children?: ReactNode }> = ({ value, disabled, label, onChange, children }) => (
	<Checkbox.Root
		size='sm'
		flexShrink={0}
		cursor={disabled ? 'not-allowed' : 'pointer'}
		checked={value === 'some' ? 'indeterminate' : value === 'all'}
		disabled={disabled}
		onCheckedChange={e => onChange(e.checked === true)}>
		<Checkbox.HiddenInput aria-label={children ? undefined : label} />
		<Checkbox.Control />
		{children && <Checkbox.Label fontWeight='400'>{children}</Checkbox.Label>}
	</Checkbox.Root>
);

/** A page that's only ticked needs no words: its tick says so. */
const STATES = {
	new: null,
	in: { color: 'fg.muted', label: 'In the knowledge base' },
	changed: { color: 'fg.warning', label: 'Changed since it was written' },
	out: { color: 'fg.muted', label: 'In the knowledge base until the next update' },
};

export const itemName = (i: { kind: string; title: string; url: string }, origin?: string) => (i.kind === 'shared' ? 'Text on many pages' : i.title || shortUrl(i.url, origin));

/** Why a page can't be ticked, or what to know before ticking it. */
const noteOf = (i: WebItem) =>
	i.needsJs && !i.words
		? 'No text. JavaScript draws it after the page opens'
		: !i.words
			? 'No text of its own'
			: i.partial || i.needsJs
				? 'Some text may be missing. JavaScript loads it later'
				: i.duplicateOf
					? 'Same text as another page'
					: '';

const Row: FC<{ item: WebItem; origin: string; open: boolean; nested?: boolean; onOpen: () => void; onTick: (on: boolean) => void }> = ({ item, origin, open, nested, onOpen, onTick }) => {
	const name = itemName(item, origin);
	const note = noteOf(item);
	const state = item.state && STATES[item.state];
	return (
		<Flex
			as='li'
			gap={3}
			align='flex-start'
			ps={nested ? 9 : 4}
			pe={3}
			py={2.5}
			borderTopWidth='1px'
			borderColor='border.muted'
			bg={open ? 'bg.muted' : undefined}>
			<Box pt='2px'>
				<Tick
					value={item.tick}
					disabled={!item.words}
					label={`Select “${name}”`}
					onChange={onTick}
				/>
			</Box>
			<Box
				as='button'
				flex={1}
				minW={0}
				textAlign='start'
				cursor='pointer'
				aria-current={open || undefined}
				onClick={onOpen}>
				<Flex
					gap={3}
					justify='space-between'
					align='baseline'>
					<Text
						fontSize='13px'
						fontWeight='500'
						truncate>
						{name}
					</Text>
					<Text
						fontSize='11px'
						color='fg.muted'
						flexShrink={0}>
						{plural(item.words, 'word')}
					</Text>
				</Flex>
				{item.kind !== 'shared' && (
					<Text
						fontSize='11px'
						color='fg.muted'
						truncate>
						{shortUrl(item.url, origin)}
					</Text>
				)}
				{note && (
					<Text
						fontSize='11px'
						color={item.words ? 'fg.warning' : 'fg.muted'}>
						{note}
					</Text>
				)}
				{state && (
					<Text
						fontSize='11px'
						color={state.color}>
						{state.label}
					</Text>
				)}
			</Box>
		</Flex>
	);
};

type ListProps = { run: WebRun; version: string; open: string; onOpen: (id: string) => void; pick: (p: WebPick) => void };

/** Pages under one address (/product/…), closed until asked for. */
const Folder: FC<ListProps & { folder: WebFolder }> = ({ run, version, folder: f, open, onOpen, pick }) => {
	const [shown, setShown] = useState(false);
	const [page, setPage] = useState(1);
	const { data, error, refetch } = useWebContentsQuery({ id: run._id, version, page, limit: LIMIT, folder: f.path }, { skip: !shown });
	const name = f.path === 'files' ? 'Files' : `${f.path}/…`;
	return (
		<>
			<Flex
				as='li'
				gap={3}
				align='center'
				ps={4}
				pe={3}
				py={2.5}
				borderTopWidth='1px'
				borderColor='border.muted'>
				<Tick
					value={!f.ticked ? '' : f.ticked >= f.able ? 'all' : 'some'}
					disabled={!f.able}
					label={`Select everything in ${name}`}
					onChange={on => pick({ on, folder: f.path })}
				/>
				<Flex
					as='button'
					flex={1}
					minW={0}
					gap={2}
					align='center'
					textAlign='start'
					cursor='pointer'
					aria-expanded={shown}
					onClick={() => setShown(!shown)}>
					{shown ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
					<Text
						fontSize='13px'
						fontWeight='500'
						truncate>
						{name}
					</Text>
					<Text
						fontSize='11px'
						color='fg.muted'
						flexShrink={0}
						ms='auto'>
						{f.ticked ? `${num(f.ticked)} of ${plural(f.pages, f.path === 'files' ? 'file' : 'page')}` : plural(f.pages, f.path === 'files' ? 'file' : 'page')}
					</Text>
				</Flex>
			</Flex>
			{shown &&
				(error ? (
					<ErrorState
						message={said(error, 'These pages couldn’t be loaded.')}
						onRetry={refetch}
					/>
				) : !data ? (
					<Text
						as='li'
						ps={9}
						py={2}
						fontSize='xs'
						color='fg.muted'>
						Loading…
					</Text>
				) : (
					data.items.map(i => (
						<Row
							key={i._id}
							nested
							item={i}
							origin={run.origin}
							open={open === i._id}
							onOpen={() => onOpen(i._id)}
							onTick={on => pick({ on, page: i._id })}
						/>
					))
				))}
			{shown && data && (
				<li>
					<Pager
						page={page}
						pages={Math.ceil(data.total / LIMIT)}
						onPage={setPage}
					/>
				</li>
			)}
		</>
	);
};

/** One page's text in sections, each with its tick. */
const Opened: FC<{ run: WebRun; version: string; id: string; pick: (p: WebPick) => void; go: Go; onBack: () => void }> = ({ run, version, id, pick, go, onBack }) => {
	const { data, error, refetch } = useWebContentQuery({ id: run._id, version, page: id });
	const [count, setCount] = useState(SECTIONS);
	const p = data?._id === id ? data : undefined;
	const back = (
		<Button
			size='xs'
			variant='ghost'
			ms={-2}
			mb={2}
			display={{ base: 'inline-flex', lg: 'none' }}
			onClick={onBack}>
			<ArrowLeft size={14} />
			All pages
		</Button>
	);
	if (!p)
		return (
			<Panel>
				{back}
				{error ? (
					<ErrorState
						message={said(error, 'This page couldn’t be loaded.')}
						onRetry={refetch}
					/>
				) : (
					<DetailSkeleton />
				)}
			</Panel>
		);
	const on = p.sections.filter(s => s.ticked).map(s => s.id);
	const note = noteOf(p);
	return (
		<Panel
			flush
			title={itemName(p, run.origin)}
			subtitle={
				p.kind === 'shared' ? (
					'Text that repeats across the website, kept once'
				) : (
					<Link
						href={p.url}
						target='_blank'
						rel='noopener noreferrer nofollow'
						overflowWrap='anywhere'>
						{shortUrl(p.url)} <ExternalLink size={11} />
					</Link>
				)
			}
			actions={<DocLink section='choose' />}>
			<Box
				display={{ base: 'block', lg: 'none' }}
				px={4}
				pt={3}>
				{back}
			</Box>
			{note && (
				<Text
					px={4}
					pt={3}
					fontSize='sm'
					color='fg.warning'>
					{note}.
				</Text>
			)}
			{!p.sections.length ? (
				<EmptyState
					title='Nothing to select here'
					description={p.needsJs ? 'This page’s text is drawn by JavaScript after it opens, so it couldn’t be read.' : 'All the text here is also on other pages. It’s under “Text on many pages”.'}
				/>
			) : (
				<>
					<Flex
						px={4}
						py={3}
						gap={3}
						align='center'
						justify='space-between'
						wrap='wrap'>
						<Tick
							value={p.tick}
							label='Select the whole page'
							onChange={v => pick({ on: v, page: id })}>
							<Text fontSize='sm'>{on.length && on.length < p.sections.length ? `${num(on.length)} of ${plural(p.sections.length, 'section')} selected` : 'Whole page'}</Text>
						</Tick>
						{p.entries > 0 && (
							<Button
								size='xs'
								variant='outline'
								onClick={() => go({ tab: 'knowledge', of: p.key, open: '' })}>
								{plural(p.entries, 'entry', 'entries')} in the knowledge base
							</Button>
						)}
					</Flex>
					{p.sections.slice(0, count).map(s => (
						<Flex
							key={s.id}
							gap={3}
							px={4}
							py={3}
							borderTopWidth='1px'
							borderColor='border.muted'
							align='flex-start'>
							<Box pt={s.blocks[0]?.type === 'heading' ? '12px' : '4px'}>
								<Tick
									value={s.ticked ? 'all' : ''}
									label={`Select the section “${s.title || 'Start of the page'}”`}
									onChange={v => pick({ page: id, sections: v ? [...on, s.id] : on.filter(x => x !== s.id) })}
								/>
							</Box>
							<Flex
								direction='column'
								gap={2}
								flex={1}
								minW={0}>
								{s.blocks.map((b, i) => (
									<BlockView
										key={i}
										block={b}
									/>
								))}
							</Flex>
						</Flex>
					))}
					<Box px={4}>
						<More
							shown={Math.min(count, p.sections.length)}
							total={p.sections.length}
							what='sections'
							onMore={() => setCount(count + SECTIONS)}
						/>
					</Box>
				</>
			)}
		</Panel>
	);
};

const Missing: FC<{ missing: { total: number; gone: number; pages: { key: string; url: string; title: string; state: 'gone' | 'unread' }[] }; origin: string }> = ({ missing: m, origin }) =>
	m.total ? (
		<Box
			px={4}
			py={3}
			borderTopWidth='1px'
			borderColor='border.muted'>
			<Text
				fontSize='xs'
				fontWeight='500'>
				{plural(m.total, 'selected page')} not found at the last reading
			</Text>
			{m.pages.map(p => (
				<Text
					key={p.key}
					mt={1}
					fontSize='xs'
					color='fg.muted'
					overflowWrap='anywhere'>
					{itemName({ kind: 'page', ...p }, origin)}: {p.state === 'gone' ? 'no longer on the website, so it will be taken out' : 'couldn’t be read this time, so what’s known about it stays'}
				</Text>
			))}
			{m.total > m.pages.length && (
				<Text
					mt={1}
					fontSize='xs'
					color='fg.muted'>
					and {num(m.total - m.pages.length)} more
				</Text>
			)}
		</Box>
	) : null;

const Contents: FC<{ run: WebRun; open: string; go: Go }> = ({ run, open, go }) => {
	const version = `${run.finishedAt}|${run.knowledge?.finishedAt || ''}|${run.knowledge?.status || ''}`;
	const pick = usePick(run._id);
	const [page, setPage] = useState(1);
	const [state, setState] = useState('');
	const [typed, setTyped] = useState('');
	const [q, setQ] = useState('');
	useEffect(() => {
		const t = setTimeout(() => {
			setQ(typed.trim());
			setPage(1);
		}, 300);
		return () => clearTimeout(t);
	}, [typed]);
	const filter = { ...(q && { q }), ...(state && { state }) };
	const args: WebContentsQuery = { id: run._id, version, page, limit: LIMIT, ...filter };
	const { data, error, isFetching, refetch } = useWebContentsQuery(args);
	const pages = Math.max(1, Math.ceil((data?.total || 0) / LIMIT));
	useEffect(() => {
		if (data && !isFetching && page > pages) setPage(pages);
	}, [data, isFetching, page, pages]);

	// On a computer the first page is open from the start; on a phone the list comes first.
	const shown = open || data?.items.find(i => i.words)?._id || '';
	const filtered = !!(q || state);
	const list = data && { ticked: data.items.filter(i => i.tick === 'all').length + data.folders.reduce((n, f) => n + f.ticked, 0) };
	const everything: WebTick = !data || !data.able ? '' : (filtered ? data.items.filter(i => i.words && !i.duplicateOf).every(i => i.tick === 'all') : data.summary.pages >= data.able && list!.ticked > 0) ? 'all' : list!.ticked || data.items.some(i => i.tick) ? 'some' : '';
	// On a phone a page opens over the list: start at its top, and come back to the same place in the list.
	const top = useRef<HTMLDivElement>(null);
	const place = useRef(0);
	const was = useRef(open);
	useEffect(() => {
		if (was.current === open) return;
		const from = was.current;
		was.current = open;
		if (window.matchMedia('(min-width: 992px)').matches) return;
		if (open && !from) top.current?.scrollIntoView();
		else if (!open) window.scrollTo(0, place.current);
	}, [open]);
	const onOpen = (id: string) => {
		place.current = window.scrollY;
		go({ open: id });
	};
	const props = { run, version, open: shown, onOpen, pick };

	if (error && !data)
		return (
			<Panel>
				<ErrorState
					message={said(error, 'The pages couldn’t be loaded.')}
					onRetry={refetch}
				/>
			</Panel>
		);
	return (
		<Box
			ref={top}
			scrollMarginTop='70px'>
			<Grid
				templateColumns={{ base: 'minmax(0, 1fr)', lg: 'minmax(300px, 2fr) minmax(0, 3fr)' }}
				gap={4}
				alignItems='start'>
				<Panel
					flush
					display={{ base: open ? 'none' : 'block', lg: 'block' }}
					title='Pages'
					subtitle='Select what the knowledge base should be written from'
					actions={<DocLink section='choose' />}>
					<Flex
						direction='column'
						gap={2}
						px={4}
						py={3}>
						<FilterInput
							width='100%'
							value={typed}
							onChange={setTyped}
							placeholder='Search titles, addresses and text'
						/>
						<Dropdown
							value={state}
							searchable={false}
							onChange={v => {
								setState(v);
								setPage(1);
							}}
							items={[
								{ value: '', label: 'All pages' },
								{ value: 'ticked', label: 'Selected' },
								{ value: 'unticked', label: 'Not selected' },
								{ value: 'in', label: 'In the knowledge base' },
								{ value: 'changed', label: 'To write or take out' },
							]}
						/>
						{!!data?.able && (
							<Box pt={1}>
								<Tick
									value={everything}
									label='Select all'
									onChange={on => pick({ on, ...filter })}>
									<Text fontSize='sm'>
										{filtered ? `Select all ${num(data.able)} found` : `Select all (${num(data.able)})`}
									</Text>
								</Tick>
							</Box>
						)}
					</Flex>
					{!data ? (
						<TableSkeleton cols={2} />
					) : !data.items.length && !data.folders.length ? (
						<EmptyState
							title={filtered ? 'No pages match' : 'No pages with text'}
							description={filtered ? 'Change the search or the filter.' : 'Nothing could be read from this website. SEO audit says why.'}
						/>
					) : (
						<Box
							as='ul'
							listStyleType='none'
							m={0}
							p={0}
							opacity={isFetching && filtered ? 0.7 : 1}>
							{page === 1 &&
								data.folders.map(f => (
									<Folder
										key={f.path}
										folder={f}
										{...props}
									/>
								))}
							{data.items.map(i => (
								<Row
									key={i._id}
									item={i}
									origin={run.origin}
									open={shown === i._id}
									onOpen={() => onOpen(i._id)}
									onTick={on => pick({ on, page: i._id })}
								/>
							))}
						</Box>
					)}
					<Pager
						page={page}
						pages={pages}
						onPage={setPage}
					/>
					{data && (
						<Missing
							missing={data.missing}
							origin={run.origin}
						/>
					)}
				</Panel>
				<Box
					minW={0}
					display={{ base: open ? 'block' : 'none', lg: 'block' }}
					position={{ lg: 'sticky' }}
					top='72px'
					maxH={{ lg: 'calc(100vh - 170px)' }}
					overflowY={{ lg: 'auto' }}
					overscrollBehavior='contain'>
					{shown ? (
						<Opened
							key={shown}
							run={run}
							version={version}
							id={shown}
							pick={pick}
							go={go}
							onBack={() => go({ open: '' })}
						/>
					) : (
						data && (
							<Panel>
								<EmptyState title='Choose a page to read its text' />
							</Panel>
						)
					)}
				</Box>
			</Grid>
			{data && (
				<SelectionBar
					run={run}
					summary={data.summary}
					onClear={() => pick({ on: false })}
					go={go}
				/>
			)}
		</Box>
	);
};

export default Contents;
