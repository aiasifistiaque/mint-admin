'use client';

import { Box, Flex, Grid } from '@chakra-ui/react';
import DocsShell from '../_components/DocsShell';
import GuideNav from '../_components/GuideNav';
import GuideHeader from '../_components/GuideHeader';
import { A, List, Note, P, Section, useHashScroll } from '../_components/prose';

/**
 * The Hades AI screen, explained (choose the AI, then each AI's key and model). Linked from its panel (`/docs/hades-ai#<section>`), in a new tab — rename a
 * section id there too.
 */

const SECTIONS = [
	{ id: 'what', title: 'What it is' },
	{ id: 'choose', title: 'Choosing the AI' },
	{ id: 'keys', title: 'Keys and models' },
	{ id: 'limit', title: 'Replies a day' },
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
				description='Which AI answers for every Hades on Hades AI, and its key and model.'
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
						<P>Agents on Hades AI use the AI, key and model you set here. Customers never see any of them.</P>
					</Section>

					<Section
						id='choose'
						title='Choosing the AI'>
						<P>
							The cards at the top pick the AI: Anthropic, OpenAI, Google Gemini or RunPod (Mint’s own Qwen model). Picking one
							asks first, then every agent on Hades AI answers with it from its next reply.
						</P>
						<List
							items={[
								<>
									<b>Anthropic</b> is recommended. The prices on Token pricing start as Anthropic’s, so credits match the bill.
								</>,
								<>
									<b>OpenAI</b> and <b>Gemini</b> work the same way. Add their model’s prices on Token pricing first: Hades AI can’t
									be switched to a model without a price.
								</>,
								<>
									<b>RunPod</b> needs no key, but it can’t save leads by itself.
								</>,
							]}
						/>
						<Note>If the chosen AI has no key, Hades AI answers on the RunPod model until you add one.</Note>
					</Section>

					<Section
						id='keys'
						title='Keys and models'>
						<P>Each AI keeps its own key and model, so you can get one ready before switching to it.</P>
						<List
							ordered
							items={[
								<>Make an API key on the account that should pay: the Anthropic Console, platform.openai.com or Google AI Studio.</>,
								<>Paste it in that AI’s panel and pick or type the model.</>,
								<>Press Test. It sends one short question and tells you how long the answer took. Nothing is saved.</>,
								<>Press Save. Keys are stored encrypted, and only their last four characters are ever shown again.</>,
							]}
						/>
						<P>
							A model with no price on Token pricing is marked in red. Hades AI can’t answer with it, as replies on it would cost
							you money that no credit pays back.
						</P>
					</Section>

					<Section
						id='limit'
						title='Replies a day'>
						<P>
							Replies a day is the most one agent answers in a day on Hades AI, 500 until you change it. Each customer can set
							their own “answers a day” lower on their Chatbot page, but never above this. Once an agent reaches it, visitors
							get the fallback message until the next day, and nothing is asked of the AI. The test chat on the Chatbot page
							isn’t counted.
						</P>
					</Section>

					<Section
						id='cost'
						title='What it costs'>
						<P>
							The provider bills the saved key for every reply from every agent on Hades AI, including the test chats customers
							run. Bigger models cost more for each reply. What customers pay for those replies in credits is set on{' '}
							<A href='/docs/hades-pricing'>Token pricing</A>.
						</P>
						<P>
							While live payments are on, a customer without credits gets no replies on Hades AI. Until then replies go on for free
							when credits run out, and the only limit is Replies a day above, for each agent:{' '}
							<A href='/docs/hades-payments#credits'>what uses credits</A>. Set a spend limit on the provider’s console as well.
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
