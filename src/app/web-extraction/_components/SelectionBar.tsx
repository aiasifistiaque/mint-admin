'use client';

import { FC, useState } from 'react';
import { Box, Button, Flex, Text } from '@chakra-ui/react';
import { Sparkles } from 'lucide-react';
import { WebRun, WebSummary } from '@/components/library';
import GenerateDialog from './GenerateDialog';
import { isWriting, num, plural } from './shared';

/** What's selected, always in reach at the bottom of the screen, and the button that turns it into knowledge. */
const SelectionBar: FC<{ run: WebRun; summary: WebSummary; onClear: () => void; go: (c: Record<string, string>) => void }> = ({ run, summary: s, onClear, go }) => {
	const [ask, setAsk] = useState(false);
	const writing = isWriting(run);
	const todo = s.new + s.changed + s.out;
	if (!s.pages && !s.out && !writing) return null;
	const parts = [s.new && `${num(s.new)} new`, s.changed && `${num(s.changed)} changed`, s.out && `${num(s.out)} to take out`].filter(Boolean).join(', ');
	return (
		<Box
			position='sticky'
			bottom={3}
			zIndex={5}
			mt={4}>
			<Flex
				align='center'
				justify='space-between'
				gap={3}
				wrap='wrap'
				px={4}
				py={3}
				bg='bg.panel'
				borderWidth='1px'
				borderColor='border'
				borderRadius='lg'
				boxShadow='md'>
				<Box
					minW={0}
					role='status'>
					<Text
						fontSize='sm'
						fontWeight='600'>
						{plural(s.pages, 'page')}, {plural(s.words, 'word')} selected
					</Text>
					<Text
						fontSize='xs'
						color='fg.muted'>
						{writing ? 'The knowledge base is being written. Changes made now are for next time.' : todo ? parts : 'All of it is in the knowledge base'}
					</Text>
				</Box>
				<Flex gap={2}>
					{s.pages > 0 && (
						<Button
							size='sm'
							variant='ghost'
							onClick={onClear}>
							Clear
						</Button>
					)}
					{writing || !todo ? (
						<Button
							size='sm'
							variant='outline'
							onClick={() => go({ tab: 'knowledge', open: '', of: '' })}>
							See the knowledge base
						</Button>
					) : (
						<Button
							size='sm'
							onClick={() => setAsk(true)}>
							<Sparkles size={14} />
							{s.in || s.changed || s.out ? 'Update knowledge base' : 'Generate knowledge base'}
						</Button>
					)}
				</Flex>
			</Flex>
			{ask && (
				<GenerateDialog
					run={run}
					onClose={() => setAsk(false)}
					onStarted={() => go({ tab: 'knowledge', open: '', of: '' })}
				/>
			)}
		</Box>
	);
};

export default SelectionBar;
