'use client';

import { Box, Flex, Grid } from '@chakra-ui/react';
import DocsShell from '../_components/DocsShell';
import GuideNav from '../_components/GuideNav';
import GuideHeader from '../_components/GuideHeader';
import { List, Note, P, Section, useHashScroll } from '../_components/prose';

/**
 * The Hades AI screen, explained. Linked from its panel (`/docs/hades-ai#<section>`), in a new tab — rename a
 * section id there too.
 */

const SECTIONS = [
	{ id: 'what', title: 'What it is' },
	{ id: 'setup', title: 'Adding the key' },
	{ id: 'cost', title: 'What it costs' },
];

const HadesAiDocs = () => {
	useHashScroll();
	return (
		<Flex
			direction='column'
			gap={6}
			pb={16}>
			<GuideHeader
				href='/docs/hades-ai'
				title='Hades AI'
				description='The key and model behind the AI that comes with every Hades.'
				open={{ href: '/hades-ai', label: 'Open Hades AI' }}
				mb={2}
			/>
			<Grid
				templateColumns={{ base: '1fr', lg: '200px minmax(0, 1fr)' }}
				gap={10}
				alignItems='start'>
				<GuideNav sections={SECTIONS} />
				<Box
					maxW='760px'
					minW={0}>
					<Section
						id='what'
						title='What it is'>
						<P>
							A Hades customer picks who their agent thinks with: Hades AI, or their own key from Claude, ChatGPT or Gemini.
							Hades AI is the choice a new agent starts with, and there is nothing for the customer to paste.
						</P>
						<P>Agents on Hades AI use the Anthropic key and model you set here. Customers never see either one.</P>
					</Section>

					<Section
						id='setup'
						title='Adding the key'>
						<List
							ordered
							items={[
								<>Make an API key in the Anthropic Console, on the account that should pay.</>,
								<>Open Hades AI, paste the key and pick a model.</>,
								<>Press Test. It sends one short question and tells you how long the answer took.</>,
								<>Press Save. Every agent on Hades AI uses it from its next reply.</>,
							]}
						/>
						<Note>
							With no key saved, Hades AI answers on the RunPod model. That model can’t save leads by itself.
						</Note>
					</Section>

					<Section
						id='cost'
						title='What it costs'>
						<P>
							Anthropic bills this key for every reply from every agent on Hades AI, including the test chats customers run.
							Bigger models cost more for each reply.
						</P>
						<P>
							The only limit today is each agent’s own “replies a day” setting, which the customer can raise. Test chats don’t
							count towards it. Watch the usage in the Anthropic Console, and set a spend limit there.
						</P>
					</Section>
				</Box>
			</Grid>
		</Flex>
	);
};

const HadesAiDocsPage = () => (
	<DocsShell
		current='/docs/hades-ai'
		requireLogin>
		<HadesAiDocs />
	</DocsShell>
);

export default HadesAiDocsPage;
