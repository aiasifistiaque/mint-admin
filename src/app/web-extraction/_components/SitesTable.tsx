'use client';

import { FC, useEffect, useState } from 'react';
import { Box, Input, Text } from '@chakra-ui/react';
import { useWebExtractionRunsQuery, WebRun } from '@/components/library';
import { Column, DataTable, dateTime, Dropdown, EmptyState, ErrorState, Panel, TableSkeleton } from '@/components/library/cl';
import { DocLink, num, Pager, plural, RunStatus, said, took } from './shared';

const LIMIT = 25;
const toFix = (r: WebRun) => r.issues.filter(i => i.level === 'bad').reduce((n, i) => n + i.pages, 0);

const COLUMNS: Column<WebRun>[] = [
	{
		key: 'name',
		label: 'Website',
		render: r => (
			<>
				<Text
					fontSize='13px'
					fontWeight='500'
					truncate>
					{r.name}
				</Text>
				<Text
					fontSize='11px'
					color='fg.muted'
					truncate>
					{(r.origin || r.url).replace(/^https?:\/\//, '')}
				</Text>
			</>
		),
	},
	{ key: 'status', label: 'Status', render: r => <RunStatus run={r} /> },
	{ key: 'pages', label: 'Pages', numeric: true, render: r => (r.stats ? num(r.stats.pages) : '—') },
	{ key: 'files', label: 'Files', numeric: true, render: r => (r.stats ? num(r.stats.files) : '—') },
	{ key: 'words', label: 'Words', numeric: true, render: r => (r.stats ? num(r.stats.words) : '—') },
	{ key: 'fix', label: 'To fix', numeric: true, render: r => (r.stats ? num(toFix(r)) : '—') },
	{ key: 'ms', label: 'Time', numeric: true, render: r => took(r.ms) },
	{ key: 'createdAt', label: 'Added', render: r => dateTime(r.createdAt) },
];

/** Every website read, newest first. It refreshes itself while any is being read. */
const SitesTable: FC<{ onOpen: (id: string) => void }> = ({ onOpen }) => {
	const [page, setPage] = useState(1);
	const [status, setStatus] = useState('');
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

	const { data, error, isLoading, refetch } = useWebExtractionRunsQuery({ page, limit: LIMIT, ...(status && { status }), ...(q && { q }) }, { pollingInterval: poll, refetchOnMountOrArgChange: true });
	const busy = data?.busy || 0;
	useEffect(() => setPoll(busy ? 3000 : 0), [busy]);
	const pages = Math.max(1, Math.ceil((data?.total || 0) / LIMIT));
	useEffect(() => {
		if (data && page > pages) setPage(pages);
	}, [data, page, pages]);
	const filtered = !!(status || q);

	return (
		<Panel
			flush
			title='Websites read'
			subtitle={busy ? `${plural(busy, 'website')} being read or waiting` : 'Open one to see its audit and pages'}
			actions={
				<>
					<Input
						size='sm'
						w='180px'
						placeholder='Search'
						aria-label='Search websites'
						value={typed}
						onChange={e => setTyped(e.target.value)}
					/>
					<Box w='150px'>
						<Dropdown
							value={status}
							searchable={false}
							onChange={v => {
								setStatus(v);
								setPage(1);
							}}
							items={[
								{ value: '', label: 'Any status' },
								{ value: 'running', label: 'Being read' },
								{ value: 'done', label: 'Done' },
								{ value: 'failed', label: 'Failed' },
							]}
						/>
					</Box>
					<DocLink section='sites' />
				</>
			}>
			{isLoading ? (
				<TableSkeleton cols={6} />
			) : error && !data ? (
				<ErrorState
					error={error}
					message={said(error, 'The websites couldn’t be loaded.')}
					onRetry={refetch}
				/>
			) : !data?.runs.length ? (
				<EmptyState
					title={filtered ? 'No websites match' : 'No websites yet'}
					description={filtered ? 'Change the search or the filter.' : 'Enter an address above to read your first one.'}
				/>
			) : (
				<DataTable
					columns={COLUMNS}
					rows={data.runs}
					rowKey={r => r._id}
					onRowClick={r => onOpen(r._id)}
				/>
			)}
			<Pager
				page={page}
				pages={pages}
				onPage={setPage}
			/>
		</Panel>
	);
};

export default SitesTable;
