'use client';

import { FC, FormEvent, useEffect, useRef, useState } from 'react';
import { Badge, Box, Button, Flex, Input, Link, Spinner, Text } from '@chakra-ui/react';
import { CircleAlert, CircleCheck, CircleDashed, CircleMinus, CircleX, ExternalLink } from 'lucide-react';
import { useCheckEmailAddressMutation } from '@/components/library';
import type { EmailCheckItem, EmailCheckResult, EmailCheckStatus } from '@/components/library';
import { Panel } from '@/components/library/cl';
import { docsPath } from '@/components/library/config/lib/constants/panel';

/**
 * Email checker (super admin): type an address and it's checked as you go —
 * its format, whether its domain resolves (A/AAAA) and whether the domain
 * has mail servers (MX). Check / Enter also asks the mail server about the
 * mailbox over SMTP (deep). The lookups run on the backend
 * (POST /admin/api/tools/email-check); all are free.
 */

const GUIDE = docsPath('/docs/email-check');

export const DocLink: FC<{ section: string; label?: string }> = ({ section, label = 'How this works' }) => (
	<Link
		href={`${GUIDE}#${section}`}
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

/** What each check verifies, under its name. */
const WHAT: Record<EmailCheckItem['key'], string> = {
	format: 'The address is shaped like one: name@domain.ending',
	domain: 'The domain exists and points somewhere (A / AAAA records)',
	mx: 'The domain says where its mail goes (MX records)',
	mailbox: 'The mail server would take mail for this address — asked over SMTP, nothing is sent',
};

const STATUS: Record<EmailCheckStatus, { label: string; color: string; Icon: any }> = {
	pass: { label: 'Passed', color: 'green.fg', Icon: CircleCheck },
	warn: { label: 'Warning', color: 'orange.fg', Icon: CircleAlert },
	fail: { label: 'Failed', color: 'red.fg', Icon: CircleX },
	error: { label: 'No answer', color: 'orange.fg', Icon: CircleAlert },
	skip: { label: 'Skipped', color: 'fg.muted', Icon: CircleMinus },
};

const VERDICT: Record<EmailCheckResult['verdict'], { label: string; palette: string; Icon: any }> = {
	valid: { label: 'Valid', palette: 'green', Icon: CircleCheck },
	risky: { label: 'Risky', palette: 'orange', Icon: CircleAlert },
	invalid: { label: 'Invalid', palette: 'red', Icon: CircleX },
};

/** Worth a lookup yet: something@something.something, no spaces. */
const looksReady = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

const Records: FC<{ check: EmailCheckItem }> = ({ check }) => {
	const r = check.records;
	const lines: string[] =
		check.key === 'domain' && r
			? [...(r.a || []).map((x: string) => `A     ${x}`), ...(r.aaaa || []).map((x: string) => `AAAA  ${x}`)]
			: check.key === 'mx' && Array.isArray(r)
				? r.map((x: any) => `MX    ${String(x.priority).padStart(3)}  ${x.exchange}`)
				: check.key === 'mailbox' && r?.host
					? [`Server  ${r.host}`, ...(r.reply ? [`Reply   ${r.reply}`] : []), ...(r.cached ? ['(answer from the last 10 minutes)'] : [])]
					: [];
	if (!lines.length) return null;
	return (
		<Box
			as='pre'
			mt={2}
			px={3}
			py={2}
			bg='bg.subtle'
			borderRadius='sm'
			fontFamily='mono'
			fontSize='12px'
			lineHeight='1.6'
			color='fg.muted'
			whiteSpace='pre-wrap'
			wordBreak='break-all'>
			{lines.slice(0, 8).join('\n')}
			{lines.length > 8 ? `\n…and ${lines.length - 8} more` : ''}
		</Box>
	);
};

const CheckRow: FC<{ check: EmailCheckItem }> = ({ check }) => {
	const s = STATUS[check.status];
	return (
		<Flex
			gap={4}
			px={5}
			py={4}
			borderTopWidth='1px'
			borderColor='border.muted'
			_first={{ borderTopWidth: 0 }}>
			<Box
				flex={1}
				minW={0}>
				<Flex
					align='center'
					gap={2}
					wrap='wrap'>
					<Text
						fontSize='sm'
						fontWeight='600'>
						{check.label}
					</Text>
					<Badge
						size='xs'
						variant='subtle'>
						Free
					</Badge>
					{check.key === 'mailbox' && <DocLink section='mailbox' />}
				</Flex>
				<Text
					fontSize='12px'
					color='fg.muted'>
					{WHAT[check.key]}
				</Text>
				<Text
					fontSize='13px'
					mt={2}>
					{check.detail}
					{check.ms !== undefined && (
						<Text
							as='span'
							color='fg.muted'
							fontSize='12px'>
							{' '}
							· {check.ms} ms
						</Text>
					)}
				</Text>
				<Records check={check} />
			</Box>
			{/* The state in words beside its icon — never colour alone. */}
			<Flex
				align='center'
				alignSelf='flex-start'
				gap={1.5}
				color={s.color}
				flexShrink={0}
				w='100px'
				justify='flex-end'>
				<s.Icon size={16} />
				<Text
					fontSize='13px'
					fontWeight='500'
					color='inherit'>
					{s.label}
				</Text>
			</Flex>
		</Flex>
	);
};

const EmailChecker: FC = () => {
	const [email, setEmail] = useState('');
	const [result, setResult] = useState<EmailCheckResult | null>(null);
	const [failed, setFailed] = useState<string | null>(null);
	const [recent, setRecent] = useState<EmailCheckResult[]>([]);
	const [check, { isLoading }] = useCheckEmailAddressMutation();
	// Only the newest request's answer is shown; earlier ones that come back late are dropped.
	const latest = useRef('');
	const seq = useRef(0);
	const [asking, setAsking] = useState(false);

	/** `deep` also asks the mail server about the mailbox (slow) — the Check button, Enter, or a past address. */
	const run = async (value: string, deep = false) => {
		const v = value.trim();
		if (!v) return;
		latest.current = v;
		const id = ++seq.current;
		setFailed(null);
		setAsking(deep);
		const res = await check({ email: v, deep });
		if (seq.current !== id) return;
		setAsking(false);
		if ('data' in res && res.data) {
			const data = res.data;
			setResult(data);
			setRecent(list => [data, ...list.filter(x => x.email.toLowerCase() !== data.email.toLowerCase())].slice(0, 10));
		} else {
			setResult(null);
			setFailed((res as any)?.error?.data?.message || 'The check didn’t go through. Try again.');
		}
	};

	// Checks by itself once typing pauses and the text looks like an address.
	useEffect(() => {
		const v = email.trim();
		if (!looksReady(v) || v === latest.current) return;
		// Re-checked when the timer fires: Enter may have started a (deep) check of this address meanwhile.
		const t = setTimeout(() => v !== latest.current && run(v), 600);
		return () => clearTimeout(t);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [email]);

	const onSubmit = (e: FormEvent) => {
		e.preventDefault();
		run(email, true);
	};

	const shown = result;
	const v = shown ? VERDICT[shown.verdict] : null;

	return (
		<Flex
			direction='column'
			gap={5}>
			<Panel
				title='Check an address'
				subtitle='Format and DNS are checked as you type. Press Check or Enter to also ask the mail server about the mailbox.'
				actions={<DocLink section='use' />}>
				<Box
					as='form'
					onSubmit={onSubmit}>
					<Flex
						gap={2}
						direction={{ base: 'column', sm: 'row' }}>
						<Input
							type='email'
							value={email}
							onChange={e => setEmail(e.target.value)}
							placeholder='name@example.com'
							autoComplete='off'
							spellCheck={false}
							autoFocus
							maxLength={320}
							aria-label='Email address'
							flex={1}
						/>
						<Button
							type='submit'
							disabled={!email.trim() || asking}
							minW='100px'>
							{asking ? <Spinner size='sm' /> : 'Check'}
						</Button>
					</Flex>
				</Box>
				{failed && (
					<Text
						mt={3}
						fontSize='sm'
						color='red.fg'>
						{failed}
					</Text>
				)}
			</Panel>

			{shown && v ? (
				<Panel
					title={
						// The Panel puts its title in a <p>, so only inline content here.
						<Box
							as='span'
							fontFamily='mono'
							wordBreak='break-all'>
							{shown.email}
						</Box>
					}
					subtitle={shown.summary}
					actions={
						<Flex
							align='center'
							gap={3}>
							<Badge
								colorPalette={v.palette}
								variant='subtle'
								gap={1}>
								<v.Icon size={12} />
								{v.label}
							</Badge>
							<DocLink section='results' />
						</Flex>
					}
					flush>
					<Box opacity={isLoading ? 0.6 : 1}>
						{shown.checks.map(c => (
							<CheckRow
								key={c.key}
								check={c}
							/>
						))}
					</Box>
					<Text
						px={5}
						py={3}
						borderTopWidth='1px'
						borderColor='border.muted'
						fontSize='12px'
						color='fg.muted'>
						{shown.checks.some(c => c.key === 'mailbox' && (c.status === 'pass' || c.status === 'warn'))
							? 'Even a mailbox the server accepts can be full, ignored, or not belong to a real person.'
							: shown.checks.some(c => c.key === 'mailbox' && c.status === 'skip')
								? 'Format and DNS show the domain can receive mail. Press Check to also ask about this mailbox.'
								: 'Only an email someone confirms proves an address works.'}
					</Text>
				</Panel>
			) : (
				<Panel flush>
					<Flex
						direction='column'
						align='center'
						textAlign='center'
						gap={2}
						py={10}
						px={5}
						color='fg.muted'>
						{isLoading ? <Spinner size='sm' /> : <CircleDashed size={20} />}
						<Text fontSize='sm'>{isLoading ? (asking ? 'Asking the mail server…' : 'Checking…') : 'Type an email address to check it.'}</Text>
					</Flex>
				</Panel>
			)}

			{recent.length > 1 && (
				<Panel
					title='Checked this session'
					subtitle='Click one to check it again.'
					flush>
					{recent.map(r => {
						const rv = VERDICT[r.verdict];
						return (
							<Flex
								key={r.email}
								as='button'
								onClick={() => {
									setEmail(r.email);
									run(r.email, true);
								}}
								w='full'
								textAlign='left'
								align='center'
								gap={3}
								px={5}
								py={2.5}
								borderTopWidth='1px'
								borderColor='border.muted'
								_first={{ borderTopWidth: 0 }}
								cursor='pointer'
								_hover={{ bg: 'bg.muted' }}>
								<Text
									flex={1}
									minW={0}
									fontFamily='mono'
									fontSize='13px'
									truncate>
									{r.email}
								</Text>
								<Badge
									colorPalette={rv.palette}
									variant='subtle'
									gap={1}
									flexShrink={0}>
									<rv.Icon size={12} />
									{rv.label}
								</Badge>
							</Flex>
						);
					})}
				</Panel>
			)}
		</Flex>
	);
};

export default EmailChecker;
