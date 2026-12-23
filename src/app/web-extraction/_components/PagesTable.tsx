'use client';

import { FC, useEffect, useState } from 'react';
import { Box, Input, Text } from '@chakra-ui/react';
import { useWebExtractionPagesQuery, WebPageRow, WebRun, WebShow } from '@/components/library';
import { Column, DataTable, Dropdown, EmptyState, ErrorState, Panel, TableSkeleton } from '@/components/library/cl';
import { DocLink, issueName, num, Outcome, Pager, plural, said, shortUrl, took } from './shared';

const LIMIT = 50;

/** Every page and file found, with what happened to it. The filters sit in the address, so Back returns to them. */
const PagesTable: FC<{ run: WebRun; show: string; issue: string; go: (c: Record<string, string>) => void }> = ({ run, show, issue, go }) => {
	const [page, setPage] = useState(1);
	const [sort, setSort] = useState('order');
	const [typed, setTyped] = useState('');
	const [q, setQ] = useState('');
	useEffect(() => {
		const t = setTimeout(() => {
			setQ(typed.trim());
			setPage(1);
		}, 300);
		return () => clearTimeout(t);
	}, [typed]);
	useEffect(() => setPage(1), [show, issue]);

	const { data, error, isFetching, refetch } = useWebExtractionPagesQuery({
		id: run._id,
		version: run.finishedAt,
		page,
		limit: LIMIT,
		sort,
		...(show && { show: show as WebShow }),
		...(issue && { issue }),
		...(q && { q }),
	});
	const pages = Math.max(1, Math.ceil((data?.total || 0) / LIMIT));
	const s = run.stats!;
	const filtered = !!(show || issue || q);

	const columns: Column<WebPageRow>[] = [
		{
			key: 'url',
			label: 'Page',
			render: p => (
				<>
					<Text
						fontSize='13px'
						fontWeight='500'
						truncate>
						{p.kind === 'shared' ? 'Text shared by many pages' : p.title || shortUrl(p.url, run.origin)}
					</Text>
					{p.kind !== 'shared' && (
						<Text
							fontSize='11px'
							color='fg.muted'
							truncate
							title={p.url}>
							{shortUrl(p.url, run.origin)}
						</Text>
					)}
				</>
			),
		},
		{
			key: 'outcome',
			label: 'Result',
			render: p => (
				<Outcome
					outcome={p.outcome}
					reason={p.reason}
					status={p.status}
				/>
			),
		},
		{
			key: 'issues',
			label: 'Problems',
			render: p => (
				<Text
					fontSize='12px'
					color='fg.muted'
					truncate
					title={p.issues?.map(issueName).join(', ')}>
					{p.issues?.length ? p.issues.map(issueName).join(', ') : '—'}
				</Text>
			),
		},
		{ key: 'words', label: 'Words', numeric: true, render: p => (p.outcome === 'ok' ? num(p.words) : '—') },
		{ key: 'linkedFrom', label: 'Linked from', numeric: true, render: p => (p.kind === 'shared' ? '—' : num(p.linkedFrom)) },
		{ key: 'ms', label: 'Answered in', numeric: true, render: p => (p.ms ? took(p.ms) : '—') },
	];

	return (
		<Panel
			flush
			title='Pages and files'
			subtitle={data ? `${plural(data.total, 'result')}. Open one to see its text` : 'Open one to see its text'}
			actions={
				<>
					<Input
						size='sm'
						w='180px'
						placeholder='Search'
						aria-label='Search titles and addresses'
						value={typed}
						onChange={e => setTyped(e.target.value)}
					/>
					<Box w='190px'>
						<Dropdown
							value={show}
							searchable={false}
							onChange={v => go({ show: v })}
							items={[
								{ value: '', label: 'Everything' },
								{ value: 'pages', label: `Pages read (${num(s.pages)})` },
								{ value: 'files', label: `Files (${num(s.filesFound)})` },
								{ value: 'broken', label: 'Broken or refused' },
								{ value: 'redirects', label: 'Redirects' },
								{ value: 'unread', label: 'Not read' },
								{ value: 'copies', label: `Copies (${num(s.copies)})` },
								{ value: 'shared', label: 'Shared text' },
							]}
						/>
					</Box>
					<Box w='220px'>
						<Dropdown
							value={issue}
							searchable={false}
							onChange={v => go({ issue: v })}
							items={[{ value: '', label: 'Any problem or none' }, ...run.issues.map(i => ({ value: i.code, label: `${issueName(i.code)} (${num(i.pages)})` }))]}
						/>
					</Box>
					<Box w='160px'>
						<Dropdown
							value={sort}
							searchable={false}
							onChange={v => {
								setSort(v);
								setPage(1);
							}}
							items={[
								{ value: 'order', label: 'As found' },
								{ value: 'words', label: 'Most words' },
								{ value: 'links', label: 'Most linked' },
								{ value: 'slow', label: 'Slowest' },
							]}
						/>
					</Box>
					<DocLink section='pages' />
				</>
			}>
			{error ? (
				<ErrorState
					error={error}
					message={said(error, 'The pages couldn’t be loaded.')}
					onRetry={refetch}
				/>
			) : !data ? (
				<TableSkeleton cols={5} />
			) : !data.pages.length ? (
				<EmptyState
					title={filtered ? 'No pages match' : 'No pages'}
					description={filtered ? 'Change the search or the filters.' : undefined}
				/>
			) : (
				<Box
					opacity={isFetching ? 0.6 : 1}
					transition='opacity 120ms'>
					<DataTable
						columns={columns}
						rows={data.pages}
						rowKey={p => p._id}
						onRowClick={p => go({ page: p._id })}
					/>
				</Box>
			)}
			<Pager
				page={page}
				pages={pages}
				onPage={setPage}
			/>
		</Panel>
	);
};

export default PagesTable;
