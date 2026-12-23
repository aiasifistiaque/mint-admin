'use client';

import { FC, useState } from 'react';
import { Box, Text } from '@chakra-ui/react';
import { Sparkles } from 'lucide-react';
import { PromptDialog, useWebKnowledgePlanQuery, useWebKnowledgeStartMutation, WebRun } from '@/components/library';
import { failed, ModelCost } from '../../doc-extraction/_components/KnowledgeList';
import { DocLink, num, plural, said } from './shared';

/** What will be written, taken out and left alone, and what it costs, before anything is sent. */
const GenerateDialog: FC<{ run: WebRun; again?: boolean; onClose: () => void; onStarted?: () => void }> = ({ run, again, onClose, onStarted }) => {
	const { currentData: plan, error } = useWebKnowledgePlanQuery({ id: run._id, again }, { refetchOnMountOrArgChange: true });
	const [start, { isLoading }] = useWebKnowledgeStartMutation();
	const [picked, setPicked] = useState('');
	const model = picked || plan?.model || '';
	const changed = plan ? plan.write - plan.isNew : 0;
	const lines = !plan
		? []
		: [
				plan.isNew && `${plural(plan.isNew, 'page')} will be written for the first time.`,
				changed && `${plural(changed, 'page')} will be written again, and the new entries replace the old.`,
				plan.out && `${plural(plan.out, 'page')} will be taken out, with ${plan.out === 1 ? 'its' : 'their'} ${plural(plan.outEntries, 'entry', 'entries')}.`,
				plan.keep && `${plural(plan.keep, 'page')} already in the knowledge base ${plan.keep === 1 ? 'stays' : 'stay'} as ${plan.keep === 1 ? 'it is' : 'they are'}.`,
			].filter(Boolean);
	const nothing = plan && !plan.write && !plan.out;
	const free = plan && !plan.write && plan.out > 0;
	return (
		<PromptDialog
			open
			tone='default'
			icon={<Sparkles size={17} />}
			title={again ? 'Write everything again' : run.knowledge?.counts ? 'Update the knowledge base' : 'Generate the knowledge base'}
			description={free ? 'Pages you no longer have selected are taken out. No AI is used for that.' : 'Claude reads the text you selected and writes articles, questions with answers, and facts. The text is sent to Anthropic with the key under Hades → Config.'}
			confirmLabel={free ? 'Take out' : again || run.knowledge?.counts ? 'Update' : 'Generate'}
			loading={isLoading}
			disabled={!plan || nothing || plan.tooMuch || (!plan.hasKey && plan.write > 0)}
			aside={<DocLink section='generate' />}
			onClose={onClose}
			onConfirm={async () => {
				try {
					await start({ id: run._id, model, ...(again && { again }) }).unwrap();
					onClose();
					onStarted?.();
				} catch (e) {
					failed('Couldn’t start', e);
				}
			}}>
			{error ? (
				<Text
					fontSize='sm'
					color='fg.error'>
					{said(error, 'The cost couldn’t be worked out. Close this and try again.')}
				</Text>
			) : (
				<>
					{lines.length > 0 && (
						<Box fontSize='sm'>
							{lines.map(l => (
								<Text key={l as string}>{l}</Text>
							))}
						</Box>
					)}
					{nothing && <Text fontSize='sm'>The knowledge base already has everything you selected.</Text>}
					{plan?.tooMuch ? (
						<Text
							fontSize='sm'
							color='fg.error'>
							That’s more than {num(plan.maxChars)} characters, too much for one go. Select fewer pages, generate, then add the rest.
						</Text>
					) : (
						!nothing &&
						!free && (
							<ModelCost
								plan={plan}
								model={model}
								onPick={setPicked}
							/>
						)
					)}
				</>
			)}
		</PromptDialog>
	);
};

export default GenerateDialog;
