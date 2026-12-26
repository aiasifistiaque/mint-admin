'use client';

import { Box, Flex, Grid } from '@chakra-ui/react';
import DocsShell from '../_components/DocsShell';
import GuideNav from '../_components/GuideNav';
import GuideHeader from '../_components/GuideHeader';
import { A, List, Note, P, Section, Terms, useHashScroll } from '../_components/prose';

/**
 * Hades pricing, explained: the Plans & fees and Token pricing pages (backend docs/hades-panel CREDITS.md). Linked
 * from their panels (`/docs/hades-pricing#<section>`), in a new tab — rename a section id there too.
 */

const SECTIONS = [
	{ id: 'how', title: 'How customers pay' },
	{ id: 'plans', title: 'Plans and the basic fee' },
	{ id: 'packs', title: 'Credit packs' },
	{ id: 'charge', title: 'The charge' },
	{ id: 'models', title: 'Model prices' },
	{ id: 'examples', title: 'What a reply costs' },
];

const HadesPricingDocs = () => {
	useHashScroll();
	return (
		<Flex
			direction='column'
			gap={6}
			pb={16}>
			<GuideHeader
				href='/docs/hades-pricing'
				title='Hades pricing'
				description='Plans and the basic fee, credit packs, and how a reply turns into credits.'
				open={{ href: '/hades-plans', label: 'Open Plans & fees' }}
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
						id='how'
						title='How customers pay'>
						<Terms
							head={['Customer picks', 'They pay']}
							rows={[
								[<b key='own'>Their own key</b>, 'The basic fee only. Their AI provider bills them for the AI, and they use no credits.'],
								[<b key='hades'>Hades AI</b>, 'The basic fee, plus credits bought from us for every reply and website analysis.'],
							]}
						/>
						<P>
							Two pages set this up: <b>Plans &amp; fees</b> (what a customer pays and buys) and <b>Token pricing</b> (how many
							credits a reply costs). Which AI Hades AI answers with is on <A href='/docs/hades-ai'>Hades AI</A>.
						</P>
					</Section>

					<Section
						id='plans'
						title='Plans and the basic fee'>
						<P>
							Each plan is a basic fee. It pays for the panel, the channels, storage and support, and never for AI. A plan is
							billed one of four ways: a free trial for some days, one payment (lifetime), every month or every year.
						</P>
						<Terms
							rows={[
								['Short name', 'Used in links, such as /start?plan=lifetime-solo. Letters, numbers and dashes.'],
								['Basic fee', 'In dollars and in taka. A taka price of 0 means the plan isn’t sold in taka.'],
								['Credits included', 'Credits the plan gives each month. For a trial: once, at sign-up, to try Hades AI with.'],
								['Agents, websites, team seats', 'How many of each the plan allows.'],
								['What it includes', 'The lines shown on the plan, one per line.'],
								['Offered', 'Switch it off to stop selling a plan. Customers already on it keep it.'],
							]}
						/>
						<Note>Edits stay on the page until you press Save at the bottom. Discard puts back what was saved.</Note>
					</Section>

					<Section
						id='packs'
						title='Credit packs'>
						<P>
							What customers on Hades AI buy. Each pack row shows what one credit costs in it, and how far that is below the
							credit’s own price, so bigger packs can be cheaper per credit.
						</P>
						<P>
							<b>Bought credits last</b> sets how many months bought credits stay usable. 0 means they never run out of date.
						</P>
					</Section>

					<Section
						id='charge'
						title='The charge'>
						<P>Every reply is charged for the tokens it actually used, then:</P>
						<Box
							as='pre'
							fontSize='xs'
							bg='bg.subtle'
							borderRadius='md'
							px={4}
							py={3}
							mb={4}
							whiteSpace='pre-wrap'>
							credits = AI cost × (1 + VAT) × (1 + overhead) × markup ÷ (1 − gateway fee) ÷ one credit’s price
						</Box>
						<Terms
							rows={[
								['VAT on the AI bill', 'What we pay on top of the provider’s bill, such as 15%.'],
								['Overhead', 'Servers, support and staff, as a share of the AI cost.'],
								['Payment gateway fee', 'What the gateway keeps from each pack sold.'],
								['Markup', 'Our profit. 1 means none; 2.5 means the price is 2.5 times the cost after VAT and overhead.'],
								['One credit', 'Its price in dollars and in taka.'],
							]}
						/>
						<P>
							The page shows what $1 of AI cost becomes, and where each credit’s price goes: the provider, VAT, overhead, the
							gateway and profit. If profit goes red, the charge is below cost.
						</P>
						<Note>
							Every save makes a new pricing version. Each reply keeps the version it was charged on, so an old charge can still
							be explained after prices change.
						</Note>
					</Section>

					<Section
						id='models'
						title='Model prices'>
						<P>
							Each model’s price per million tokens, as the provider’s price page gives it. There are five kinds of token:
						</P>
						<List
							items={[
								<>
									<b>Input</b>: the new part of each message.
								</>,
								<>
									<b>Cache write (5 minutes / 1 hour)</b>: the agent’s knowledge, the first time it is sent.
								</>,
								<>
									<b>Cache read</b>: the same knowledge on every later message, at a fraction of the price.
								</>,
								<>
									<b>Output</b>: the reply.
								</>,
							]}
						/>
						<P>
							Some models cost more once a prompt passes a size. Claude Haiku 5.5 costs five times as much above 100,000 tokens,
							for the whole request. Switch on <b>Costs more for long prompts</b> and enter both the size and the higher prices.
						</P>
						<Note tone='warn'>
							A model that isn’t in this list can’t be charged in credits. Add a model here before choosing it on Hades AI. The model Hades AI answers with can’t be removed.
						</Note>
					</Section>

					<Section
						id='examples'
						title='What a reply costs'>
						<P>
							Enter a customer’s sizes: their knowledge, the chat so far, and the reply. The table shows, for each model, the
							credits for the first message (the knowledge is written to the cache), later messages (it is read from the cache),
							a five-message chat, and how many such chats the first pack buys. Nothing here is saved.
						</P>
					</Section>
				</Box>
			</Grid>
		</Flex>
	);
};

const HadesPricingDocsPage = () => (
	<DocsShell
		current='/docs/hades-pricing'
		requireLogin>
		<HadesPricingDocs />
	</DocsShell>
);

export default HadesPricingDocsPage;
