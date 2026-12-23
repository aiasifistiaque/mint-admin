'use client';

import { FC, ReactNode, useState } from 'react';
import { Badge, Box, Button, Flex, Grid, Link, Tabs, Text } from '@chakra-ui/react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { useWebExtractionPageQuery, useWebExtractionRunQuery, WebPageFull } from '@/components/library';
import { bytes, ConsoleTabs, DetailSkeleton, EmptyState, ErrorState, Panel } from '@/components/library/cl';
import { BlockView, Code, CopyDownload, More } from '../../doc-extraction/_components/Result';
import { whereOf } from '../../doc-extraction/_components/shared';
import { DocLink, Fact, issueName, ISSUES, num, Outcome, plural, said, shortUrl, took } from './shared';

const STEP = 200;
const Out: FC<{ url: string; children?: ReactNode }> = ({ url, children }) => (
	<Link
		href={url}
		target='_blank'
		rel='noopener noreferrer nofollow'
		overflowWrap='anywhere'>
		{children || url}
	</Link>
);

const Label: FC<{ children: ReactNode; count?: number }> = ({ children, count }) => (
	<>
		{children}
		{!!count && (
			<Badge
				size='xs'
				variant='subtle'>
				{num(count)}
			</Badge>
		)}
	</>
);

const TextTab: FC<{ p: WebPageFull }> = ({ p }) => {
	const [count, setCount] = useState(STEP);
	const blocks = p.blocks || [];
	const shared = new Set(p.shared || []);
	if (!blocks.length)
		return (
			<EmptyState
				title='No text was found'
				description={p.issues?.includes('needs_js') ? 'This page’s text is drawn by JavaScript, which isn’t read yet.' : p.reason || undefined}
			/>
		);
	return (
		<Flex
			direction='column'
			gap={3}
			maxW='860px'>
			{shared.size > 0 && (
				<Text
					fontSize='xs'
					color='fg.muted'>
					Greyed text is also on many other pages. It’s kept once, under Shared text.
				</Text>
			)}
			{blocks.slice(0, count).map((b, i) => (
				<Box
					key={i}
					opacity={shared.has(i) ? 0.5 : undefined}>
					<BlockView block={b} />
				</Box>
			))}
			<More
				shown={Math.min(count, blocks.length)}
				total={blocks.length}
				what='blocks'
				onMore={() => setCount(count + STEP)}
			/>
		</Flex>
	);
};

const ChunksTab: FC<{ p: WebPageFull }> = ({ p }) => {
	const [count, setCount] = useState(50);
	const chunks = p.chunks || [];
	if (!chunks.length)
		return (
			<EmptyState
				title='No chunks'
				description={p.duplicateOf ? 'This page is a copy, so its text is taken from the original.' : 'There’s no text here that isn’t also on other pages.'}
			/>
		);
	return (
		<Flex
			direction='column'
			gap={3}>
			{chunks.slice(0, count).map((c, i) => (
				<Box
					key={c.id}
					p={3}
					borderWidth='1px'
					borderColor='border.muted'
					borderRadius='md'>
					<Flex
						justify='space-between'
						gap={3}
						mb={2}
						fontSize='xs'
						color='fg.muted'>
						<Box minW={0}>
							{i + 1}
							{c.heading.length > 0 && ` · ${c.heading.join(' › ')}`}
						</Box>
						<Box flexShrink={0}>{[p.kind === 'file' && whereOf(c.source), `${num(c.chars)} characters`].filter(Boolean).join(' · ')}</Box>
					</Flex>
					<Text
						fontSize='13px'
						lineHeight='1.6'
						whiteSpace='pre-wrap'
						wordBreak='break-word'>
						{c.text}
					</Text>
				</Box>
			))}
			<More
				shown={Math.min(count, chunks.length)}
				total={chunks.length}
				what='chunks'
				onMore={() => setCount(count + 50)}
			/>
		</Flex>
	);
};

/** A titled list that draws a first part. */
const Items: FC<{ title: string; items: ReactNode[]; note?: string }> = ({ title, items, note }) => {
	const [count, setCount] = useState(50);
	if (!items.length) return null;
	return (
		<Box>
			<Text
				fontSize='sm'
				fontWeight='600'>
				{title} ({num(items.length)})
			</Text>
			{note && (
				<Text
					fontSize='xs'
					color='fg.muted'>
					{note}
				</Text>
			)}
			<Flex
				as='ul'
				direction='column'
				gap={1.5}
				mt={2}
				fontSize='sm'
				listStyleType='none'>
				{items.slice(0, count).map((x, i) => (
					<li key={i}>{x}</li>
				))}
			</Flex>
			<More
				shown={Math.min(count, items.length)}
				total={items.length}
				what='items'
				onMore={() => setCount(count + 200)}
			/>
		</Box>
	);
};

const Links: FC<{ p: WebPageFull; origin?: string; onOpen: (id: string) => void }> = ({ p, origin, onOpen }) => {
	const named = (l: { url: string; text: string }) => (
		<>
			{l.text && <Text as='span'>{l.text}: </Text>}
			<Out url={l.url}>{shortUrl(l.url, origin)}</Out>
		</>
	);
	const empty = !p.brokenLinks?.length && !p.linkedBy.length && !p.external?.length && !p.images?.length && !p.embeds?.length;
	return empty ? (
		<EmptyState title='No links or images' />
	) : (
		<Flex
			direction='column'
			gap={6}>
			<Items
				title='Broken links on this page'
				items={(p.brokenLinks || []).map(named)}
			/>
			<Items
				title='Pages that link here'
				note={p.linkedBy.length >= 50 ? 'The first 50.' : undefined}
				items={p.linkedBy.map(l => (
					<Button
						key={l._id}
						size='xs'
						variant='plain'
						px={0}
						h='auto'
						whiteSpace='normal'
						textAlign='start'
						textDecoration='underline'
						onClick={() => onOpen(l._id)}>
						{l.title || shortUrl(l.url, origin)}
					</Button>
				))}
			/>
			<Items
				title='Links to other websites'
				note='These aren’t tested.'
				items={(p.external || []).map(named)}
			/>
			<Items
				title='Images'
				note={p.noAlt ? `${num(p.noAlt)} without a description` : undefined}
				items={(p.images || []).map(i => (
					<>
						{i.alt && <Text as='span'>{i.alt}: </Text>}
						<Out url={i.src}>{shortUrl(i.src, origin)}</Out>
					</>
				))}
			/>
			<Items
				title='Videos and maps'
				items={(p.embeds || []).map(u => (
					<Out
						key={u}
						url={u}
					/>
				))}
			/>
		</Flex>
	);
};

/** One page or file of a website: what happened, its problems, and everything read from it. */
const PageView: FC<{ run: string; page: string; onBack: () => void; onOpen: (id: string) => void }> = ({ run, page, onBack, onOpen }) => {
	const [tab, setTab] = useState('text');
	const { data: site } = useWebExtractionRunQuery(run);
	const { currentData: p, error, refetch } = useWebExtractionPageQuery({ id: run, page });
	const back = (
		<Button
			size='xs'
			variant='ghost'
			alignSelf='flex-start'
			ms={-2}
			onClick={onBack}>
			<ArrowLeft size={14} />
			{site?.name || 'The website'}
		</Button>
	);
	if (!p)
		return (
			<>
				{back}
				<Panel>
					{error ? (
						<ErrorState
							message={said(error, 'This page couldn’t be loaded.')}
							onRetry={refetch}
						/>
					) : (
						<DetailSkeleton />
					)}
				</Panel>
			</>
		);

	const shared = p.kind === 'shared';
	const origin = site?.origin;
	const read = p.outcome === 'ok';
	const base = shared ? 'shared-text' : shortUrl(p.url, origin).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 80) || 'home';
	return (
		<>
			{back}
			<Panel
				title={shared ? 'Text shared by many pages' : p.title || shortUrl(p.url, origin)}
				subtitle={
					shared ? (
						'Text that repeats across the website, kept once'
					) : (
						<Out url={p.url}>
							{shortUrl(p.url)} <ExternalLink size={11} />
						</Out>
					)
				}
				actions={<DocLink section='page' />}>
				<Flex
					direction='column'
					gap={4}>
					<Grid
						templateColumns='repeat(auto-fit, minmax(110px, 1fr))'
						gap={4}>
						<Fact label='Result'>
							<Outcome
								outcome={p.outcome}
								status={p.status}
							/>
						</Fact>
						{read && <Fact label='Words'>{num(p.words)}</Fact>}
						{p.kind === 'page' && read && p.ownWords !== undefined && <Fact label='Only on this page'>{plural(p.ownWords, 'word')}</Fact>}
						{!shared && <Fact label='Linked from'>{plural(p.linkedFrom || 0, 'page')}</Fact>}
						{p.depth !== undefined && p.depth !== null && <Fact label='Clicks from home'>{num(p.depth)}</Fact>}
						{!!p.bytes && p.kind === 'file' && <Fact label='Size'>{bytes(p.bytes)}</Fact>}
						{!!p.ms && <Fact label='Answered in'>{took(p.ms)}</Fact>}
						{p.lang && <Fact label='Language'>{p.lang}</Fact>}
					</Grid>
					{p.reason && <Text fontSize='sm'>{p.reason}</Text>}
					{p.to && (
						<Text fontSize='sm'>
							Sends visitors to <Out url={p.to}>{shortUrl(p.to, origin)}</Out>
						</Text>
					)}
					{p.duplicateOf && (
						<Text fontSize='sm'>
							A copy of <Out url={p.duplicateOf}>{shortUrl(p.duplicateOf, origin)}</Out>
						</Text>
					)}
					{p.description && <Fact label='Description'>{p.description}</Fact>}
					{!!p.warnings?.length && (
						<Box
							fontSize='xs'
							color='fg.muted'>
							{p.warnings.map((w, i) => (
								<Text key={i}>{w.message}</Text>
							))}
						</Box>
					)}
				</Flex>
			</Panel>
			{!!p.issues?.length && (
				<Panel
					title='Problems on this page'
					actions={<DocLink section='audit' />}>
					<Flex
						direction='column'
						gap={3}>
						{p.issues.map(c => (
							<Box key={c}>
								<Text
									fontSize='sm'
									fontWeight='500'>
									{issueName(c)}
								</Text>
								<Text
									fontSize='xs'
									color='fg.muted'>
									{ISSUES[c]?.help}
								</Text>
							</Box>
						))}
					</Flex>
				</Panel>
			)}
			{read ? (
				<ConsoleTabs
					value={tab}
					onChange={setTab}
					tabs={[
						{ value: 'text', label: 'Text' },
						{ value: 'markdown', label: 'Markdown' },
						{ value: 'chunks', label: <Label count={p.chunks?.length}>Chunks</Label> },
						...(p.kind === 'page'
							? [
									{ value: 'links', label: 'Links and images' },
									{ value: 'data', label: <Label count={p.data?.length}>Data</Label> },
								]
							: []),
					]}>
					<Tabs.Content
						value='text'
						p={0}>
						<Panel
							title='Text'
							subtitle='What was read, without menus and footers'
							actions={<DocLink section='page' />}>
							<TextTab p={p} />
						</Panel>
					</Tabs.Content>
					<Tabs.Content
						value='markdown'
						p={0}>
						<Panel
							title='Markdown'
							subtitle='The text with its headings, lists and tables marked'
							actions={
								<CopyDownload
									text={p.markdown}
									name={`${base}.md`}
									type='text/markdown'
								/>
							}>
							<Code text={p.markdown} />
						</Panel>
					</Tabs.Content>
					<Tabs.Content
						value='chunks'
						p={0}>
						<Panel
							title='Chunks'
							subtitle='The pieces a chatbot will search'
							actions={<DocLink section='page' />}>
							<ChunksTab p={p} />
						</Panel>
					</Tabs.Content>
					<Tabs.Content
						value='links'
						p={0}>
						<Panel
							title='Links and images'
							actions={<DocLink section='page' />}>
							<Links
								p={p}
								origin={origin}
								onOpen={onOpen}
							/>
						</Panel>
					</Tabs.Content>
					<Tabs.Content
						value='data'
						p={0}>
						<Panel
							title='Data'
							subtitle='What the page tells search engines about itself'
							actions={<DocLink section='page' />}>
							{p.data?.length ? (
								<Flex
									direction='column'
									gap={5}>
									{p.data.map((d, i) => (
										<Box key={i}>
											<Text
												fontSize='sm'
												fontWeight='600'
												mb={1}>
												{d.type}
												{d.name && `: ${d.name}`}
											</Text>
											{d.pairs.length > 0 && <BlockView block={{ type: 'kv', pairs: d.pairs }} />}
											{d.faq?.map((f, n) => (
												<Box
													key={n}
													mt={2}
													fontSize='sm'>
													<Text fontWeight='500'>{f.q}</Text>
													<Text whiteSpace='pre-wrap'>{f.a}</Text>
												</Box>
											))}
										</Box>
									))}
								</Flex>
							) : (
								<EmptyState
									title='No data on this page'
									description='Some pages describe a product, business or questions in a form search engines read. This one doesn’t.'
								/>
							)}
						</Panel>
					</Tabs.Content>
				</ConsoleTabs>
			) : (
				p.linkedBy.length > 0 && (
					<Panel
						title='Where it’s linked'
						actions={<DocLink section='page' />}>
						<Links
							p={{ ...p, images: [], external: [], embeds: [] }}
							origin={origin}
							onOpen={onOpen}
						/>
					</Panel>
				)
			)}
		</>
	);
};

export default PageView;
