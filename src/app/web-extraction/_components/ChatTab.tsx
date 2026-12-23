'use client';

import { FC, FormEvent, useEffect, useRef, useState } from 'react';
import { Box, Button, Flex, Link, Spinner, Text, Textarea } from '@chakra-ui/react';
import { ChevronDown, ChevronRight, SendHorizontal, SquarePen } from 'lucide-react';
import { useWebChatMutation, useWebChatReadyQuery, WebChatReply, WebRun } from '@/components/library';
import { DetailSkeleton, Dropdown, EmptyState, ErrorState, Panel } from '@/components/library/cl';
import { usd } from '../../doc-extraction/_components/KnowledgeList';
import { DocLink, isWriting, num, plural, said, shortUrl } from './shared';

type Message = { role: 'user'; text: string } | ({ role: 'assistant' } & WebChatReply);

/** Sent back with each question. The server uses the last of them. */
const KEEP = 12;
const MAX = 2000;

/** Which entries an answer came from, opened to compare them. */
const Sources: FC<{ reply: WebChatReply; origin: string }> = ({ reply, origin }) => {
	const [open, setOpen] = useState(false);
	return (
		<Box mt={2}>
			<Button
				size='xs'
				variant='ghost'
				ms={-2}
				aria-expanded={open}
				onClick={() => setOpen(!open)}>
				{open ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
				From {plural(reply.sources.length, 'entry', 'entries')}
			</Button>
			{open && (
				<Flex
					as='ul'
					listStyleType='none'
					direction='column'
					gap={3}
					mt={1}
					ps={3}
					borderStartWidth='2px'
					borderColor='border'>
					{reply.sources.map(s => (
						<Box
							as='li'
							key={s._id}
							overflowWrap='anywhere'>
							<Text
								fontSize='xs'
								fontWeight='600'>
								{s.title}
							</Text>
							<Text
								fontSize='xs'
								whiteSpace='pre-wrap'>
								{s.content}
							</Text>
							<Text
								fontSize='xs'
								color='fg.muted'>
								From{' '}
								<Link
									href={s.url}
									target='_blank'
									rel='noopener noreferrer nofollow'
									variant='underline'>
									{s.pageTitle || shortUrl(s.url, origin)}
								</Link>
							</Text>
						</Box>
					))}
				</Flex>
			)}
		</Box>
	);
};

const Answer: FC<{ reply: WebChatReply; origin: string }> = ({ reply, origin }) => (
	<Box
		alignSelf='flex-start'
		maxW={{ base: '100%', md: '85%' }}
		minW={0}>
		<Text
			fontSize='sm'
			whiteSpace='pre-wrap'
			overflowWrap='anywhere'
			color={reply.kind === 'not_found' ? 'fg.muted' : undefined}>
			{reply.text}
		</Text>
		{reply.check.length > 0 && (
			<Text
				mt={1}
				fontSize='xs'
				color='fg.warning'
				overflowWrap='anywhere'>
				Not found in the knowledge base: {reply.check.join(', ')}
			</Text>
		)}
		{reply.sources.length > 0 && (
			<Sources
				reply={reply}
				origin={origin}
			/>
		)}
	</Box>
);

/** Ask the knowledge base questions to see how it does. The conversation lives here only. */
const ChatTab: FC<{ run: WebRun; go: (c: Record<string, string>) => void }> = ({ run, go }) => {
	const { data: ready, error, refetch } = useWebChatReadyQuery({ id: run._id, version: `${run.knowledge?.finishedAt || ''}|${run.knowledge?.status || ''}` }, { refetchOnMountOrArgChange: true });
	const [ask, { isLoading }] = useWebChatMutation();
	const [messages, setMessages] = useState<Message[]>([]);
	const [text, setText] = useState('');
	const [problem, setProblem] = useState('');
	const [picked, setPicked] = useState('');
	const list = useRef<HTMLDivElement>(null);
	const box = useRef<HTMLTextAreaElement>(null);
	// A new chat leaves the answer of the old one behind.
	const chat = useRef(0);
	const model = picked || ready?.model || '';
	const spent = messages.reduce((n, m) => n + (m.role === 'assistant' ? m.usd : 0), 0);
	const last = messages[messages.length - 1];
	const looked = messages.flatMap(m => (m.role === 'assistant' ? [m.looked] : [])).at(-1);

	useEffect(() => {
		list.current?.scrollTo({ top: list.current.scrollHeight });
	}, [messages, isLoading, problem]);

	const send = async (question: string, before: Message[]) => {
		const mine = chat.current;
		const next: Message[] = [...before, { role: 'user', text: question }];
		setMessages(next);
		setProblem('');
		try {
			const reply = await ask({ id: run._id, model, messages: next.slice(-KEEP).map(m => ({ role: m.role, text: m.text })) }).unwrap();
			if (mine === chat.current) setMessages([...next, { role: 'assistant', ...reply }]);
		} catch (e) {
			if (mine === chat.current) setProblem(said(e, 'No answer came back. Try again.'));
		}
		if (mine === chat.current) box.current?.focus({ preventScroll: true });
	};
	// A question that got no answer is replaced by the next one.
	const answered = last?.role === 'user' ? messages.slice(0, -1) : messages;
	const submit = (e?: FormEvent) => {
		e?.preventDefault();
		const question = text.trim();
		if (!question || isLoading) return;
		setText('');
		void send(question, answered);
	};

	if (!ready)
		return (
			<Panel title='Chat'>
				{error ? (
					<ErrorState
						message={said(error, 'The chat couldn’t be opened.')}
						onRetry={refetch}
					/>
				) : (
					<DetailSkeleton />
				)}
			</Panel>
		);

	if (!ready.entries)
		return (
			<Panel
				title='Chat'
				actions={<DocLink section='chat' />}>
				<EmptyState
					title={isWriting(run) ? 'The knowledge base is being written' : 'No knowledge base yet'}
					description={isWriting(run) ? 'You can chat with it as soon as it’s finished.' : 'The chat answers only from the knowledge base. Select pages under Contents and generate it first.'}
					action={
						<Button
							size='sm'
							variant='outline'
							onClick={() => go({ tab: isWriting(run) ? 'knowledge' : 'contents' })}>
							{isWriting(run) ? 'See how it’s going' : 'Go to Contents'}
						</Button>
					}
				/>
			</Panel>
		);

	return (
		<Panel
			flush
			title='Chat'
			subtitle={`Answers only from the ${plural(ready.entries, 'entry', 'entries')} in this knowledge base. The chat isn’t saved.`}
			actions={
				<>
					<DocLink section='chat' />
					<Button
						size='xs'
						variant='outline'
						disabled={!messages.length}
						onClick={() => {
							chat.current += 1;
							setMessages([]);
							setProblem('');
							box.current?.focus();
						}}>
						<SquarePen size={13} />
						New chat
					</Button>
				</>
			}>
			<Flex
				ref={list}
				role='log'
				aria-label='Conversation'
				tabIndex={0}
				direction='column'
				gap={5}
				px={4}
				py={4}
				minH='260px'
				maxH='max(260px, calc(100dvh - 380px))'
				overflowY='auto'
				overscrollBehavior='contain'>
				{!messages.length && (
					<Flex
						direction='column'
						align='flex-start'
						gap={2}
						my='auto'>
						<Text
							fontSize='sm'
							color='fg.muted'>
							Ask something a visitor would ask.{ready.ideas.length > 0 && ' For example:'}
						</Text>
						{ready.ideas.map(q => (
							<Button
								key={q}
								size='sm'
								variant='outline'
								h='auto'
								minH='36px'
								py={2}
								maxW='100%'
								whiteSpace='normal'
								textAlign='start'
								disabled={isLoading || !ready.hasKey}
								onClick={() => void send(q, [])}>
								{q}
							</Button>
						))}
					</Flex>
				)}
				{messages.map((m, i) =>
					m.role === 'user' ? (
						<Box
							key={i}
							alignSelf='flex-end'
							maxW='85%'
							px={3}
							py={2}
							bg='bg.muted'
							borderRadius='lg'
							fontSize='sm'
							whiteSpace='pre-wrap'
							overflowWrap='anywhere'>
							{m.text}
						</Box>
					) : (
						<Answer
							key={i}
							reply={m}
							origin={run.origin}
						/>
					)
				)}
				{isLoading && last?.role === 'user' && (
					<Flex
						align='center'
						gap={2}
						fontSize='sm'
						color='fg.muted'>
						<Spinner size='xs' />
						Looking in the knowledge base
					</Flex>
				)}
				{problem && last?.role === 'user' && (
					<Flex
						align='center'
						gap={3}
						wrap='wrap'>
						<Text
							fontSize='sm'
							color='fg.error'>
							{problem}
						</Text>
						<Button
							size='xs'
							variant='outline'
							onClick={() => void send(last.text, answered)}>
							Try again
						</Button>
					</Flex>
				)}
			</Flex>
			<Box
				as='form'
				onSubmit={submit}
				px={4}
				py={3}
				borderTopWidth='1px'
				borderColor='border.muted'>
				{!ready.hasKey && (
					<Text
						fontSize='sm'
						color='fg.warning'
						mb={2}>
						There’s no Anthropic key yet. Add one under Hades → Config first.
					</Text>
				)}
				<Flex
					gap={2}
					align='flex-end'>
					<Textarea
						ref={box}
						aria-label='Your question'
						placeholder='Ask a question'
						autoresize
						rows={1}
						minH='40px'
						maxH='160px'
						fontSize={{ base: '16px', md: 'sm' }}
						maxLength={MAX}
						value={text}
						disabled={!ready.hasKey}
						onChange={e => setText(e.target.value)}
						onKeyDown={e => {
							// Enter also ends a word being typed in Bangla: that one doesn't send.
							if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e);
						}}
					/>
					<Button
						type='submit'
						h='40px'
						loading={isLoading}
						disabled={!text.trim() || !ready.hasKey}>
						<SendHorizontal size={15} />
						Send
					</Button>
				</Flex>
				<Flex
					mt={3}
					gap={3}
					align='center'
					justify='space-between'
					wrap='wrap'>
					<Box
						w='320px'
						maxW='100%'>
						<Dropdown
							value={model}
							onChange={setPicked}
							items={ready.models}
							aria-label='Model'
						/>
					</Box>
					<Text
						fontSize='xs'
						color='fg.muted'>
						{spent ? `This chat has cost ${usd(spent)}` : 'Each question is charged to your Anthropic account'}
						{looked && looked.entries < looked.of && ` · last answer searched ${num(looked.of)} entries and read ${num(looked.entries)}`}
					</Text>
				</Flex>
				{isWriting(run) && (
					<Text
						mt={2}
						fontSize='xs'
						color='fg.muted'>
						The knowledge base is being updated. Until that’s finished, answers come from the entries before it.
					</Text>
				)}
			</Box>
		</Panel>
	);
};

export default ChatTab;
