'use client';

import { Box, Flex, Grid } from '@chakra-ui/react';
import DocsShell from '../_components/DocsShell';
import GuideNav from '../_components/GuideNav';
import GuideHeader from '../_components/GuideHeader';
import { A, List, Note, P, Section, useHashScroll } from '../_components/prose';

/**
 * Hades → Payments, explained: the gateway, its sandbox and live accounts, and what a payment does. Linked from the
 * page's panels (`/docs/hades-payments#<section>`), in a new tab — rename a section id there too.
 */

const SECTIONS = [
	{ id: 'what', title: 'What it is' },
	{ id: 'choose', title: 'Choosing the gateway' },
	{ id: 'polar', title: 'Connecting Polar' },
	{ id: 'paddle', title: 'Connecting Paddle' },
	{ id: 'test', title: 'Trying a payment' },
	{ id: 'live', title: 'Going live' },
	{ id: 'payments', title: 'What a payment does' },
	{ id: 'credits', title: 'What uses credits' },
	{ id: 'fees', title: 'What they charge' },
];

const HadesPaymentsDocs = () => {
	useHashScroll();
	return (
		<Flex
			direction='column'
			gap={6}
			pb={16}>
			<GuideHeader
				href='/docs/hades-payments'
				title='Hades payments'
				description='Take payments for credits and plans with Polar or Paddle, on the sandbox or for real.'
				open={{ href: '/hades-payments', label: 'Open Payments' }}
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
							Hades customers buy credits and plans on the Billing page of their panel. This page decides who takes the money:
							Polar or Paddle. Both are the seller on the customer’s receipt, so they work out and pay the sales tax in each
							country.
						</P>
						<P>
							What’s for sale and its price in dollars come from <A href='/docs/hades-pricing'>Plans & fees</A>. There is nothing
							to make at the gateway: a price you change there is the price of the next checkout.
						</P>
					</Section>

					<Section
						id='choose'
						title='Choosing the gateway'>
						<P>
							Pick Polar, Paddle or None in the first panel. Each gateway has two accounts, Sandbox and Live, with a key of its
							own, and you pick which one it uses. So you can get Live ready while customers are still on the sandbox.
						</P>
						<List
							items={[
								<>
									If the account in use has no key, customers see their credits but can’t buy.
								</>,
								<>
									Switching gateways only changes the next checkout. Subscriptions stay where they were bought and keep renewing, so
									keep the old gateway’s key.
								</>,
								<>
									<b>None</b> stops new sales. It cancels nothing.
								</>,
							]}
						/>
					</Section>

					<Section
						id='polar'
						title='Connecting Polar'>
						<List
							ordered
							items={[
								<>
									Open sandbox.polar.sh for the sandbox, or polar.sh for the live account. They are separate: each needs its own
									sign-up, organization and token.
								</>,
								<>
									Go to Settings → Access Tokens and create a token with <b>No expiration</b>. When a token expires, payments stop.
								</>,
								<>Tick the scopes listed under the box on this page.</>,
								<>Paste the token and press Connect.</>,
							]}
						/>
						<P>Connecting checks the token and sets up the webhook. Customers pay on Polar’s own page and come back to Billing.</P>
					</Section>

					<Section
						id='paddle'
						title='Connecting Paddle'>
						<List
							ordered
							items={[
								<>
									Open sandbox-vendors.paddle.com for the sandbox, or vendors.paddle.com for the live account. They are separate:
									each needs its own sign-up and key.
								</>,
								<>Go to Developer Tools → Authentication and create an API key that doesn’t expire.</>,
								<>Tick the permissions listed under the box on this page.</>,
								<>Paste the key and press Connect.</>,
							]}
						/>
						<P>
							Connecting checks the key, then sets up the webhook, the token that opens the checkout, and the account’s default
							payment link if it has none. Paddle’s checkout opens over a page of the Hades panel.
						</P>
						<Note>
							On the live account, Paddle opens a checkout only on a website it has approved. Ask for the Hades panel’s domain in
							Paddle under Checkout → Website approval, then press Check again here.
						</Note>
					</Section>

					<Section
						id='test'
						title='Trying a payment'>
						<List
							ordered
							items={[
								<>Pick the gateway, leave it on Sandbox and connect its sandbox key.</>,
								<>Open any Hades panel and go to Billing. It says it is in test mode.</>,
								<>Buy a credit pack with card number 4242 4242 4242 4242, any future date and any CVC.</>,
								<>You come back to Billing with the credits added, and the payment shows under Last payments here.</>,
							]}
						/>
						<Note>
							Anyone can pay with a test card, so the sandbox has a balance of its own, shown as Test credits. Hades never uses
							those, and test plans never turn into real ones.
						</Note>
					</Section>

					<Section
						id='live'
						title='Going live'>
						<P>
							Connect the live key first and wait until it says Ready. Then pick Live. From then on checkouts take real money, and
							customers need credits: Hades AI stops for those who have run out. Tell them before you switch.
						</P>
					</Section>

					<Section
						id='payments'
						title='What a payment does'>
						<List
							items={[
								<>
									<b>A credit pack</b> adds its credits as soon as the gateway says it was paid.
								</>,
								<>
									<b>A plan</b> starts at once and gives its included credits every month. Monthly and yearly plans renew by
									themselves; a customer cancels under Manage billing, and the plan runs to the end of the time paid for.
								</>,
								<>
									<b>A refund</b> is made at the gateway, not here. It takes back the same share of the pack’s credits, and the
									balance can go below 0. A lifetime plan refunded in full ends.
								</>,
								<>
									<b>Failed</b> payments say why under Last payments. “Not paid” means the customer opened a checkout and left.
								</>,
							]}
						/>
						<Note>A plan’s limits on agents, websites and seats aren’t enforced yet.</Note>
					</Section>

					<Section
						id='credits'
						title='What uses credits'>
						<P>
							Every reply on Hades AI, in the test chat too, and every AI analysis of a website takes credits for the tokens the AI
							used, at the prices on <A href='/docs/hades-pricing#charge'>Token pricing</A>. A failed one takes nothing, and so do
							replies on a customer’s own AI key or on the RunPod model.
						</P>
						<List
							items={[
								<>
									<b>Each organization starts with the trial’s credits</b>, once: the Credits included of the trial on Plans &amp;
									fees. Organizations from before credits get them too.
								</>,
								<>
									<b>Running low:</b> the people who manage the project get an email and a notification when a fifth of their last
									top-up is left, and again at zero.
								</>,
								<>
									<b>At zero</b>, while live payments are on, customers’ visitors get the fallback message until credits are added. A
									reply already on its way is finished, so a balance can end slightly below 0; the next top-up pays that off.
								</>,
								<>
									<b>With no live payments on</b>, balances go down to zero and Hades AI goes on answering, as there’s nothing to
									buy. You pay the AI provider for those replies.
								</>,
							]}
						/>
					</Section>

					<Section
						id='fees'
						title='What they charge'>
						<P>
							In December 2026 both charge 5% + 50¢ for each payment on their standard plan. On a $10 pack that is $1.00, or 10%.
							Token pricing works out what a credit costs with one percentage, the gateway fee, so set it to match the packs you
							sell most. <A href='/docs/hades-pricing#charge'>How the charge is worked out</A>.
						</P>
					</Section>
				</Box>
			</Grid>
		</Flex>
	);
};

const HadesPaymentsDocsPage = () => (
	<DocsShell
		current='/docs/hades-payments'
		requireLogin>
		<HadesPaymentsDocs />
	</DocsShell>
);

export default HadesPaymentsDocsPage;
