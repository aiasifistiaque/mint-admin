'use client';

import { FC, useEffect, useState } from 'react';
import { Box, Button, Flex, Input, Text } from '@chakra-ui/react';
import { DocRun, useDocExtractionRunsQuery } from '@/components/library';
import { bytes, Column, DataTable, dateTime, Dropdown, EmptyState, ErrorState, Panel, TableSkeleton } from '@/components/library/cl';
import { DocLink, num, plural, RunStatus, took, TYPE_NAMES, typeName } from './shared';

const LIMIT = 25;

const COLUMNS: Column<DocRun>[] = [
	{ key: 'name', label: 'File', render: r => <Text as='span' fontSize='13px' fontWeight='500' title={r.name}>{r.name}</Text> },
	{ key: 'type', label: 'Type', render: r => typeName(r.type) },
	{ key: 'status', label: 'Status', render: r => <RunStatus run={r} /> },
	{ key: 'words', label: 'Words', numeric: true, render: r => (r.stats ? num(r.stats.words) : '—') },
	{ key: 'tables', label: 'Tables', numeric: true, render: r => (r.stats ? num(r.stats.tables) : '—') },
	{ key: 'ocr', label: 'OCR pages', numeric: true, render: r => (r.stats ? num(r.stats.ocrPages) : '—') },
	{ key: 'warnings', label: 'Warnings', numeric: true, render: r => (r.warnings.length ? num(r.warnings.length) : '—') },
	{ key: 'size', label: 'Size', numeric: true, render: r => bytes(r.bytes) },
	{ key: 'ms', label: 'Time', numeric: true, render: r => took(r.ms) },
	{ key: 'createdAt', label: 'Uploaded', render: r => dateTime(r.createdAt) },
];

/** Every past run, newest first. It refreshes itself while anything is being read. */
const RunsTable: FC<{ onOpen: (id: string) => void }> = ({ onOpen }) => {
	const [page, setPage] = useState(1);
	const [type, setType] = useState('');
	const [show, setShow] = useState('');
	const [typed, setTyped] = useState('');
	const [q, setQ] = useState('');
	const [poll, setPoll] = useState(0);

	useEffect(() => {
		const t = setTimeout(() => {
			setQ(typed.trim());
			setPage(1);
		}, 300);
		return () => clearTimeout(t);
	}, [typed]);

	const { data, error, isLoading, refetch } = useDocExtractionRunsQuery(
		{
			page,
			limit: LIMIT,
			...(type && { type }),
			...(show === 'warnings' ? { warnings: '1' as const } : show && { status: show }),
			...(q && { q }),
		},
		{ pollingInterval: poll, refetchOnMountOrArgChange: true }
	);
	const busy = data?.busy || 0;
	useEffect(() => setPoll(busy ? 2000 : 0), [busy]);

	const pages = Math.max(1, Math.ceil((data?.total || 0) / LIMIT));
	// Deleting the last row of the last page leaves that page empty.
	useEffect(() => {
		if (data && page > pages) setPage(pages);
	}, [data, page, pages]);
	const filtered = !!(type || show || q);

	return (
		<Panel
			flush
			title='Files read'
			subtitle={busy ? `${plural(busy, 'file')} being read or waiting` : 'Open a file to see what was read'}
			actions={
				<>
					<Input
						size='sm'
						w='180px'
						placeholder='Search by name'
						aria-label='Search by name'
						value={typed}
						onChange={e => setTyped(e.target.value)}
					/>
					<Box w='140px'>
						<Dropdown
							value={type}
							searchable={false}
							onChange={v => {
								setType(v);
								setPage(1);
							}}
							items={[{ value: '', label: 'Any type' }, ...Object.entries(TYPE_NAMES).map(([value, label]) => ({ value, label }))]}
						/>
					</Box>
					<Box w='150px'>
						<Dropdown
							value={show}
							onChange={v => {
								setShow(v);
								setPage(1);
							}}
							items={[
								{ value: '', label: 'All files' },
								{ value: 'warnings', label: 'Has warnings' },
								{ value: 'done', label: 'Done' },
								{ value: 'failed', label: 'Failed' },
							]}
						/>
					</Box>
					<DocLink section='files' />
				</>
			}>
			{isLoading ? (
				<TableSkeleton cols={6} />
			) : error && !data ? (
				<ErrorState
					error={error}
					message={(error as any)?.data?.message || 'The files couldn’t be loaded.'}
					onRetry={refetch}
				/>
			) : !data?.runs.length ? (
				<EmptyState
					title={filtered ? 'No files match' : 'No files yet'}
					description={filtered ? 'Change the search or the filters.' : 'Upload a file above to see what can be read from it.'}
				/>
			) : (
				<DataTable
					columns={COLUMNS}
					rows={data.runs}
					rowKey={r => r._id}
					onRowClick={r => onOpen(r._id)}
				/>
			)}
			{pages > 1 && (
				<Flex
					align='center'
					justify='flex-end'
					gap={2}
					px={4}
					py={3}>
					<Text
						fontSize='xs'
						color='fg.muted'>
						Page {page} of {pages}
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
		</Panel>
	);
};

export default RunsTable;
