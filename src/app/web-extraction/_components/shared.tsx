'use client';

import { FC, ReactNode } from 'react';
import { Box, Button, Flex, Switch, Text } from '@chakra-ui/react';
import { DocLink as GuideLink, Labelled, said } from '../../hades-ai/_components/shared';
import { num, plural, took } from '../../doc-extraction/_components/shared';
import { WebIssueLevel, WebOutcome, WebRun } from '@/components/library';
import { Dropdown, StatusDot } from '@/components/library/cl';

/** Pieces the Web extraction page's parts share. */

export { Labelled, num, plural, said, took };

export const DocLink: FC<{ section: string; label?: string }> = props => (
	<GuideLink
		guide='/docs/web-extraction'
		{...props}
	/>
);

/** Each problem: its name, what it means and what to do. */
export const ISSUES: Record<string, { label: string; help: string }> = {
	broken: { label: 'Broken page', help: 'The page or file gives an error. Bring it back, or take out the links to it.' },
	unreachable: { label: 'Didn’t answer', help: 'The page gave no answer in time. Open it to see if it works for you.' },
	broken_links: { label: 'Links to a broken page', help: 'A link on the page leads to an error. Open the page here to see which.' },
	missing_title: { label: 'No title', help: 'Search results show the title. Give the page one.' },
	needs_js: { label: 'Text drawn by JavaScript', help: 'The page arrives without its text, so it couldn’t be read here. Search engines can miss it too.' },
	partial_js: { label: 'Some text loaded by JavaScript', help: 'Part of the page arrives after it opens, so it wasn’t read here. Search engines can miss it too.' },
	refused: { label: 'Refused', help: 'The website wouldn’t let the reader open it. It may need a login.' },
	duplicate_title: { label: 'Same title as another page', help: 'Give each page its own title, so people can tell them apart in search results.' },
	missing_description: { label: 'No description', help: 'Add a meta description. Search results often show it under the title.' },
	missing_h1: { label: 'No main heading', help: 'Add one H1 heading that says what the page is about.' },
	thin: { label: 'Very little text', help: 'The page has fewer than 50 words. Add text, or join it with another page.' },
	noindex: { label: 'Hidden from search engines', help: 'The page asks not to be listed (noindex). Fine if you meant it.' },
	slow: { label: 'Slow to answer', help: 'The page took over 3 seconds to start answering.' },
	images_without_alt: { label: 'Images without a description', help: 'Add alt text, so people who can’t see the images know what they show.' },
	not_linked: { label: 'No page links to it', help: 'It’s in the sitemap, but no page that was read links to it. Visitors can’t find it by clicking.' },
	duplicate_content: { label: 'Same text as another page', help: 'Keep one, or name the original with a canonical tag.' },
	duplicate_description: { label: 'Same description as another page', help: 'Write a description for each page.' },
	long_title: { label: 'Long title', help: 'Titles over 65 characters are usually cut in search results.' },
	several_h1: { label: 'Several main headings', help: 'One H1 is clearer. Make the others H2.' },
	not_in_sitemap: { label: 'Not in the sitemap', help: 'Add the page to the sitemap, so search engines find it sooner.' },
	cut: { label: 'Too long to read whole', help: 'Only the first part of the page or file was kept.' },
};
export const issueName = (code: string) => ISSUES[code]?.label || code;

export const LEVELS: Record<WebIssueLevel, { label: string; tone: 'failed' | 'pending' | 'idle' }> = {
	bad: { label: 'Fix', tone: 'failed' },
	warn: { label: 'Improve', tone: 'pending' },
	info: { label: 'Note', tone: 'idle' },
};

const OUTCOMES: Record<WebOutcome, { label: string; tone: 'running' | 'failed' | 'pending' | 'idle' }> = {
	ok: { label: 'Read', tone: 'running' },
	redirect: { label: 'Redirects', tone: 'idle' },
	broken: { label: 'Broken', tone: 'failed' },
	refused: { label: 'Refused', tone: 'pending' },
	unreachable: { label: 'No answer', tone: 'failed' },
	blocked: { label: 'Off limits', tone: 'idle' },
	skipped: { label: 'Not read', tone: 'idle' },
	other: { label: 'Not a page', tone: 'idle' },
	unreadable: { label: 'Unreadable', tone: 'pending' },
};
export const Outcome: FC<{ outcome: WebOutcome; reason?: string; status?: number }> = ({ outcome, reason, status }) => (
	<StatusDot
		tone={OUTCOMES[outcome]?.tone || 'idle'}
		label={`${OUTCOMES[outcome]?.label || outcome}${status && status >= 400 ? ` (${status})` : ''}`}
		title={reason || undefined}
	/>
);

export const isWriting = (run?: WebRun) => run?.knowledge?.status === 'queued' || run?.knowledge?.status === 'running';
export const isBusy = (run?: WebRun) => run?.status === 'queued' || run?.status === 'running';

const TONES = { queued: 'pending', running: 'maintenance', done: 'running', failed: 'failed' } as const;
export const RunStatus: FC<{ run: WebRun }> = ({ run }) => (
	<StatusDot
		tone={TONES[run.status]}
		label={{ queued: 'Waiting', running: run.progress.read ? `Reading, ${plural(run.progress.read, 'page')}` : 'Reading', done: 'Done', failed: 'Failed' }[run.status]}
		title={run.error || undefined}
	/>
);

/** "/pricing" for a page of the site, the whole address for anything else. */
export const shortUrl = (url: string, origin?: string) => {
	const path = origin && url.startsWith(origin) ? url.slice(origin.length) || '/' : url.replace(/^https?:\/\//, '');
	try {
		return decodeURI(path);
	} catch {
		return path;
	}
};

export const PAGE_ITEMS = [
	{ value: '100', label: '100 pages' },
	{ value: '500', label: '500 pages' },
	{ value: '1000', label: '1,000 pages' },
	{ value: '3000', label: '3,000 pages' },
];

const Toggle: FC<{ checked: boolean; onChange: (v: boolean) => void; label: string; hint: string }> = ({ checked, onChange, label, hint }) => (
	<Switch.Root
		size='sm'
		alignItems='flex-start'
		checked={checked}
		onCheckedChange={e => onChange(e.checked)}>
		<Switch.HiddenInput />
		<Switch.Control mt='2px'>
			<Switch.Thumb />
		</Switch.Control>
		<Switch.Label fontWeight='400'>
			<Text
				fontSize='sm'
				lineHeight='1.4'>
				{label}
			</Text>
			<Text
				fontSize='11px'
				color='fg.muted'>
				{hint}
			</Text>
		</Switch.Label>
	</Switch.Root>
);

export type Options = { maxPages: number; files: boolean; robots: boolean };
/** How to read a website: the same choices when starting and when reading again. */
export const OptionFields: FC<{ value: Options; onChange: (v: Options) => void }> = ({ value, onChange }) => (
	<Flex
		direction='column'
		gap={3}>
		<Labelled label='Read up to'>
			<Dropdown
				value={String(value.maxPages)}
				searchable={false}
				onChange={v => onChange({ ...value, maxPages: Number(v) })}
				items={PAGE_ITEMS.some(i => i.value === String(value.maxPages)) ? PAGE_ITEMS : [{ value: String(value.maxPages), label: plural(value.maxPages, 'page') }, ...PAGE_ITEMS]}
			/>
		</Labelled>
		<Toggle
			checked={value.files}
			onChange={files => onChange({ ...value, files })}
			label='Read linked files'
			hint='PDF, Word, Excel and CSV. Up to 50.'
		/>
		<Toggle
			checked={value.robots}
			onChange={robots => onChange({ ...value, robots })}
			label='Follow robots.txt'
			hint='Turn off only for a website you’re allowed to read in full.'
		/>
	</Flex>
);

export const Fact: FC<{ label: string; children: ReactNode }> = ({ label, children }) => (
	<Box minW={0}>
		<Text
			fontSize='xs'
			color='fg.muted'>
			{label}
		</Text>
		<Box
			fontSize='sm'
			fontWeight='500'>
			{children}
		</Box>
	</Box>
);

export const Pager: FC<{ page: number; pages: number; onPage: (n: number) => void }> = ({ page, pages, onPage }) =>
	pages < 2 ? null : (
		<Flex
			align='center'
			justify='flex-end'
			gap={2}
			px={4}
			py={3}>
			<Text
				fontSize='xs'
				color='fg.muted'>
				Page {num(page)} of {num(pages)}
			</Text>
			<Button
				size='xs'
				variant='outline'
				disabled={page <= 1}
				onClick={() => onPage(page - 1)}>
				Previous
			</Button>
			<Button
				size='xs'
				variant='outline'
				disabled={page >= pages}
				onClick={() => onPage(page + 1)}>
				Next
			</Button>
		</Flex>
	);
