'use client';

import { FC, useMemo, useState } from 'react';
import { Badge, Box, Button, Flex, Table, Tabs, Text, useClipboard } from '@chakra-ui/react';
import { Check, Copy, Download } from 'lucide-react';
import { DocBlock, DocResult, DocTable, saveFile } from '@/components/library';
import { ConsoleTabs, EmptyState, Panel } from '@/components/library/cl';
import { DocLink, num, plural, whereOf } from './shared';

/**
 * One finished run's result in tabs. A file can hold 100,000 rows, so every tab draws a first part and offers more;
 * copies and downloads always take the whole thing. Web extraction shows its pages with the same pieces.
 */

const BLOCKS = 200;
const ROWS = 50;
const TEXT = 100_000;

const csvCell = (s: string) => (/[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
/** With a byte order mark, so Excel opens Bangla correctly. */
const toCsv = (t: DocTable) => `\ufeff${[t.header, ...t.rows].map(r => r.map(c => csvCell(String(c ?? ''))).join(',')).join('\n')}\n`;
const save = (text: string, name: string, type: string) => saveFile({ blob: new Blob([text], { type }), name });

export const More: FC<{ shown: number; total: number; what: string; onMore: () => void }> = ({ shown, total, what, onMore }) =>
	shown >= total ? null : (
		<Flex
			align='center'
			gap={3}
			py={2}>
			<Text
				fontSize='xs'
				color='fg.muted'>
				Showing {num(shown)} of {num(total)} {what}
			</Text>
			<Button
				size='xs'
				variant='outline'
				onClick={onMore}>
				Show more
			</Button>
		</Flex>
	);

const TableView: FC<{ table: DocTable }> = ({ table }) => {
	const [rows, setRows] = useState(ROWS);
	return (
		<Box>
			<Box
				overflowX='auto'
				borderWidth='1px'
				borderColor='border.muted'
				borderRadius='md'>
				<Table.Root size='sm'>
					{table.header.some(Boolean) && (
						<Table.Header>
							<Table.Row bg='bg.subtle'>
								{table.header.map((h, i) => (
									<Table.ColumnHeader
										key={i}
										fontSize='12px'
										borderColor='border.muted'>
										{h}
									</Table.ColumnHeader>
								))}
							</Table.Row>
						</Table.Header>
					)}
					<Table.Body>
						{table.rows.slice(0, rows).map((row, i) => (
							<Table.Row
								key={i}
								bg='transparent'>
								{row.map((cell, j) => (
									<Table.Cell
										key={j}
										fontSize='13px'
										borderColor='border.muted'
										whiteSpace='pre-wrap'
										verticalAlign='top'>
										{cell}
									</Table.Cell>
								))}
							</Table.Row>
						))}
					</Table.Body>
				</Table.Root>
			</Box>
			<More
				shown={Math.min(rows, table.rows.length)}
				total={table.rows.length}
				what='rows'
				onMore={() => setRows(rows + ROWS * 10)}
			/>
		</Box>
	);
};

const HEADING = { 1: '20px', 2: '17px', 3: '15px', 4: '14px' };

export const BlockView: FC<{ block: DocBlock }> = ({ block }) => {
	switch (block.type) {
		case 'heading':
			return (
				<Text
					as={`h${block.level + 1}` as 'h2'}
					fontSize={HEADING[block.level] || '14px'}
					fontWeight='600'
					mt={2}>
					{block.text}
				</Text>
			);
		case 'paragraph':
			return (
				<Box>
					<Text
						fontSize='sm'
						lineHeight='1.65'
						whiteSpace='pre-wrap'>
						{block.text}
					</Text>
					{block.ocr && (
						<Text
							fontSize='11px'
							color='fg.muted'>
							Read with OCR{block.confidence !== undefined && `, ${Math.round(block.confidence)}% sure`}
						</Text>
					)}
				</Box>
			);
		case 'list':
			return (
				<Box
					as={block.ordered ? 'ol' : 'ul'}
					ps={5}
					fontSize='sm'
					lineHeight='1.65'
					listStyleType={block.ordered ? 'decimal' : 'disc'}>
					{block.items.map((item, i) => (
						<li key={i}>{item}</li>
					))}
				</Box>
			);
		case 'table':
			return (
				<Box>
					{(block.caption || block.sheet) && (
						<Text
							fontSize='xs'
							color='fg.muted'
							mb={1}>
							{block.caption || `Sheet “${block.sheet}”`}
						</Text>
					)}
					<TableView table={block} />
				</Box>
			);
		case 'kv':
			return (
				<Box
					as='dl'
					display='grid'
					gridTemplateColumns='minmax(100px, max-content) 1fr'
					columnGap={5}
					rowGap={1}
					fontSize='sm'>
					{block.pairs.map((p, i) => (
						<Box
							key={i}
							display='contents'>
							<Box
								as='dt'
								color='fg.muted'>
								{p.key}
							</Box>
							<Box
								as='dd'
								whiteSpace='pre-wrap'>
								{p.value}
							</Box>
						</Box>
					))}
				</Box>
			);
		case 'pagebreak':
			return (
				<Flex
					align='center'
					gap={3}
					color='fg.muted'
					fontSize='11px'>
					<Box
						flex={1}
						h='1px'
						bg='border.muted'
					/>
					Page {block.page}
					<Box
						flex={1}
						h='1px'
						bg='border.muted'
					/>
				</Flex>
			);
		default:
			return null;
	}
};

const Preview: FC<{ result: DocResult }> = ({ result }) => {
	const [count, setCount] = useState(BLOCKS);
	if (!result.blocks.length)
		return (
			<EmptyState
				title='No text was found'
				description='If this is a scan, press Read again and choose another OCR option.'
			/>
		);
	return (
		<Flex
			direction='column'
			gap={3}
			maxW='860px'>
			{result.blocks.slice(0, count).map((b, i) => (
				<BlockView
					key={i}
					block={b}
				/>
			))}
			<More
				shown={Math.min(count, result.blocks.length)}
				total={result.blocks.length}
				what='blocks'
				onMore={() => setCount(count + BLOCKS)}
			/>
		</Flex>
	);
};

/** Raw text in a scrolling box, cut on screen past TEXT characters. */
export const Code: FC<{ text: string }> = ({ text }) => (
	<Box>
		{text.length > TEXT && (
			<Text
				fontSize='xs'
				color='fg.muted'
				mb={2}>
				Showing the first {num(TEXT)} of {num(text.length)} characters. Copy and Download take all of it.
			</Text>
		)}
		<Box
			as='pre'
			p={3}
			maxH='640px'
			overflow='auto'
			fontSize='12px'
			lineHeight='1.6'
			fontFamily='mono'
			whiteSpace='pre-wrap'
			wordBreak='break-word'
			bg='bg.subtle'
			borderRadius='md'
			tabIndex={0}>
			{text.slice(0, TEXT)}
		</Box>
	</Box>
);

export const CopyDownload: FC<{ text: string; name: string; type: string }> = ({ text, name, type }) => {
	const { copy, copied } = useClipboard({ value: text });
	return (
		<>
			<Button
				size='xs'
				variant='outline'
				onClick={copy}>
				{copied ? <Check size={13} /> : <Copy size={13} />}
				{copied ? 'Copied' : 'Copy'}
			</Button>
			<Button
				size='xs'
				variant='outline'
				onClick={() => save(text, name, type)}>
				<Download size={13} />
				Download
			</Button>
		</>
	);
};

const Tables: FC<{ tables: DocTable[]; base: string }> = ({ tables, base }) => {
	const [count, setCount] = useState(10);
	return (
		<Flex
			direction='column'
			gap={4}>
			{!tables.length && (
				<Panel>
					<EmptyState title='No tables in this file' />
				</Panel>
			)}
			{tables.slice(0, count).map((t, i) => (
				<Panel
					key={i}
					title={t.caption || `Table ${i + 1}`}
					subtitle={[whereOf({ page: t.page, sheet: t.sheet }), plural(t.rows.length, 'row'), plural(t.header.length, 'column')].filter(Boolean).join(' · ')}
					actions={
						<Button
							size='xs'
							variant='outline'
							onClick={() => save(toCsv(t), `${base}-table-${i + 1}.csv`, 'text/csv')}>
							<Download size={13} />
							CSV
						</Button>
					}>
					<TableView table={t} />
				</Panel>
			))}
			<More
				shown={Math.min(count, tables.length)}
				total={tables.length}
				what='tables'
				onMore={() => setCount(count + 10)}
			/>
		</Flex>
	);
};

const Chunks: FC<{ result: DocResult }> = ({ result }) => {
	const [count, setCount] = useState(50);
	const { chunks } = result;
	if (!chunks.length) return <EmptyState title='No chunks, because no text was found' />;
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
						<Box flexShrink={0}>{[whereOf(c.source), `${num(c.chars)} characters`].filter(Boolean).join(' · ')}</Box>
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

const Warnings: FC<{ result: DocResult }> = ({ result }) =>
	result.warnings.length ? (
		<Flex
			direction='column'
			gap={3}>
			{result.warnings.map((w, i) => (
				<Box key={i}>
					<Text fontSize='sm'>{w.message}</Text>
					<Text
						fontSize='xs'
						color='fg.muted'>
						{[whereOf(w), w.code].filter(Boolean).join(' · ')}
					</Text>
				</Box>
			))}
		</Flex>
	) : (
		<EmptyState
			title='No warnings'
			description='Nothing was skipped, cut short or guessed.'
		/>
	);

/** Only built when its tab is open: for a big file the JSON is many MB of text. */
const JsonTab: FC<{ result: DocResult; base: string }> = ({ result, base }) => {
	const json = useMemo(() => JSON.stringify(result, null, 2), [result]);
	return (
		<Panel
			title='JSON'
			subtitle='The whole result, as other parts of Mint receive it'
			actions={
				<CopyDownload
					text={json}
					name={`${base}.json`}
					type='application/json'
				/>
			}>
			<Code text={json} />
		</Panel>
	);
};

const label = (name: string, count?: number) => (
	<>
		{name}
		{!!count && (
			<Badge
				size='xs'
				variant='subtle'>
				{num(count)}
			</Badge>
		)}
	</>
);

const Result: FC<{ result: DocResult }> = ({ result }) => {
	const [tab, setTab] = useState('preview');
	const tables = useMemo(() => result.blocks.filter((b): b is DocTable => b.type === 'table'), [result]);
	const base = result.file.name.replace(/\.[^.]+$/, '') || 'document';
	return (
		<ConsoleTabs
			value={tab}
			onChange={setTab}
			tabs={[
				{ value: 'preview', label: 'Preview' },
				{ value: 'text', label: 'Text' },
				{ value: 'markdown', label: 'Markdown' },
				{ value: 'tables', label: label('Tables', tables.length) },
				{ value: 'chunks', label: label('Chunks', result.chunks.length) },
				{ value: 'json', label: 'JSON' },
				{ value: 'warnings', label: label('Warnings', result.warnings.length) },
			]}>
			<Tabs.Content
				value='preview'
				p={0}>
				<Panel
					title='Preview'
					subtitle='What was read, drawn as a document'
					actions={<DocLink section='result' />}>
					<Preview result={result} />
				</Panel>
			</Tabs.Content>
			<Tabs.Content
				value='text'
				p={0}>
				<Panel
					title='Text'
					subtitle='Just the words'
					actions={
						<CopyDownload
							text={result.text}
							name={`${base}.txt`}
							type='text/plain'
						/>
					}>
					<Code text={result.text} />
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
							text={result.markdown}
							name={`${base}.md`}
							type='text/markdown'
						/>
					}>
					<Code text={result.markdown} />
				</Panel>
			</Tabs.Content>
			<Tabs.Content
				value='tables'
				p={0}>
				<Tables
					tables={tables}
					base={base}
				/>
			</Tabs.Content>
			<Tabs.Content
				value='chunks'
				p={0}>
				<Panel
					title='Chunks'
					subtitle='The pieces a chatbot will search'
					actions={<DocLink section='chunks' />}>
					<Chunks result={result} />
				</Panel>
			</Tabs.Content>
			<Tabs.Content
				value='json'
				p={0}>
				<JsonTab
					result={result}
					base={base}
				/>
			</Tabs.Content>
			<Tabs.Content
				value='warnings'
				p={0}>
				<Panel
					title='Warnings'
					subtitle='Anything skipped, cut short or guessed'
					actions={<DocLink section='warnings' />}>
					<Warnings result={result} />
				</Panel>
			</Tabs.Content>
		</ConsoleTabs>
	);
};

export default Result;
