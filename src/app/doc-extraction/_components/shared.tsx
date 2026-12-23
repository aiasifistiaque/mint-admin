'use client';

import { FC } from 'react';
import { DocLink as GuideLink, said } from '../../hades-ai/_components/shared';
import { DocOcr, DocRun } from '@/components/library';
import { StatusDot } from '@/components/library/cl';

/** Pieces the Document extraction page's parts share. */

export { said };

export const DocLink: FC<{ section: string; label?: string }> = props => (
	<GuideLink
		guide='/docs/doc-extraction'
		{...props}
	/>
);

export const TYPE_NAMES: Record<string, string> = {
	pdf: 'PDF',
	docx: 'Word',
	doc: 'Word (.doc)',
	xlsx: 'Excel',
	xls: 'Excel (.xls)',
	csv: 'CSV',
	json: 'JSON',
	text: 'Text',
	image: 'Image',
};
export const typeName = (type?: string) => (type ? TYPE_NAMES[type] || type : '—');

export const OCR_ITEMS: { value: DocOcr; label: string }[] = [
	{ value: 'auto', label: 'Only where there’s no text' },
	{ value: 'always', label: 'Every PDF page' },
	{ value: 'off', label: 'Off' },
];
export const LANG_ITEMS = [
	{ value: 'eng+ben', label: 'English and Bangla' },
	{ value: 'eng', label: 'English' },
	{ value: 'ben', label: 'Bangla' },
];

export const isBusy = (run?: DocRun) => run?.status === 'queued' || run?.status === 'running';

export const isBuilding = (run?: DocRun) => run?.knowledge?.status === 'queued' || run?.knowledge?.status === 'running';

export const took = (ms?: number) => (ms === undefined ? '—' : ms < 1000 ? `${ms} ms` : ms < 60_000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.floor(ms / 60_000)} min ${Math.round((ms % 60_000) / 1000)} s`);
export const num = (n?: number) => (n ?? 0).toLocaleString('en-US');
export const plural = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;

const TONES = { queued: 'pending', running: 'maintenance', done: 'running', failed: 'failed' } as const;

export const RunStatus: FC<{ run: DocRun }> = ({ run }) => {
	const p = run.progress;
	const label = { queued: 'Waiting', running: p?.of ? `Reading ${p.done} of ${p.of}` : 'Reading', done: 'Done', failed: 'Failed' }[run.status];
	return (
		<StatusDot
			tone={TONES[run.status]}
			label={label}
			title={run.error || undefined}
		/>
	);
};

/** Where a block, chunk or warning came from. */
export const whereOf = (s: { page?: number; pages?: [number, number]; sheet?: string; rows?: [number, number] }) =>
	[
		s.sheet && `Sheet “${s.sheet}”`,
		s.pages ? `Pages ${s.pages[0]}–${s.pages[1]}` : s.page && `Page ${s.page}`,
		s.rows && `Rows ${s.rows[0]}–${s.rows[1]}`,
	]
		.filter(Boolean)
		.join(' · ');
