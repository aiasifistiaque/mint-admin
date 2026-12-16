'use client';

import { FC, ReactNode, useEffect, useState } from 'react';
import { Field, Flex, Input, InputProps, Link, Text } from '@chakra-ui/react';
import { ExternalLink } from 'lucide-react';
import { docsPath } from '@/components/library/config/lib/constants/panel';

/** Pieces the super admin's Hades pages share: Hades AI, Plans & fees, Token pricing. */

export const said = (err: any, fallback: string) => err?.data?.message || fallback;

/** "How this works" → the page's guide section, in a new tab (docs/<guide>#<section>). */
export const DocLink: FC<{ guide: string; section: string; label?: string }> = ({ guide, section, label = 'How this works' }) => (
	<Link
		href={`${docsPath(guide)}#${section}`}
		target='_blank'
		rel='noopener noreferrer'
		display='inline-flex'
		alignItems='center'
		gap={1}
		fontSize='xs'
		color='fg.muted'
		flexShrink={0}
		_hover={{ color: 'fg', textDecoration: 'underline' }}>
		{label}
		<ExternalLink size={11} />
	</Link>
);

export const PageTitle: FC<{ icon: ReactNode; title: string; children: ReactNode }> = ({ icon, title, children }) => (
	<>
		<Flex
			align='center'
			gap={2}>
			{icon}
			<Text
				as='h1'
				fontSize='xl'
				fontWeight='600'
				letterSpacing='-0.01em'>
				{title}
			</Text>
		</Flex>
		<Text
			fontSize='sm'
			color='fg.muted'
			mb={4}
			maxW='720px'>
			{children}
		</Text>
	</>
);

/**
 * A number typed as text, so "0." and "" can sit in the box while typing; the parsed number goes out as soon as it is
 * one. `scale` shows a stored fraction as a percentage (0.15 ↔ 15).
 */
export const Num: FC<
	Omit<InputProps, 'value' | 'onChange'> & { value: number; onChange: (n: number) => void; scale?: number; suffix?: ReactNode }
> = ({ value, onChange, scale = 1, suffix, ...props }) => {
	const shown = (v: number) => (Number.isFinite(v) ? String(+(v * scale).toFixed(6)) : '');
	const [text, setText] = useState(shown(value));
	useEffect(() => {
		if (Number(text) / scale !== value) setText(shown(value));
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [value, scale]);
	const box = (
		<Input
			size='sm'
			inputMode='decimal'
			value={text}
			onChange={e => {
				const t = e.target.value.replace(/[^\d.]/g, '');
				setText(t);
				const n = Number(t);
				if (t !== '' && Number.isFinite(n)) onChange(n / scale);
				else if (t === '') onChange(0);
			}}
			{...props}
		/>
	);
	if (!suffix) return box;
	return (
		<Flex
			align='center'
			gap={1.5}
			w='full'>
			{box}
			<Text
				fontSize='xs'
				color='fg.muted'
				flexShrink={0}>
				{suffix}
			</Text>
		</Flex>
	);
};

/** A labelled field, small, for the dense grids on these pages. */
export const Labelled: FC<{ label: ReactNode; hint?: ReactNode; children: ReactNode }> = ({ label, hint, children }) => (
	<Field.Root gap={1}>
		<Field.Label
			fontSize='xs'
			color='fg.muted'
			fontWeight='500'>
			{label}
		</Field.Label>
		{children}
		{hint && (
			<Field.HelperText
				fontSize='11px'
				mt={0}>
				{hint}
			</Field.HelperText>
		)}
	</Field.Root>
);

export const usd = (n: number, digits = 2) => `$${n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
export const taka = (n: number) => `৳${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
export const credits = (n: number, digits = 1) => n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
