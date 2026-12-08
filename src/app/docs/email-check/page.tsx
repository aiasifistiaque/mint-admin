'use client';

import { Box, Flex, Grid } from '@chakra-ui/react';
import DocsShell from '../_components/DocsShell';
import GuideNav from '../_components/GuideNav';
import GuideHeader from '../_components/GuideHeader';
import { C, List, Note, P, Section, Terms, useHashScroll } from '../_components/prose';

/**
 * The Email checker, explained. Linked from the checker's panels
 * (`/docs/email-check#<section>`), in a new tab — rename a section id there too.
 */

const SECTIONS = [
	{ id: 'what', title: 'What it is' },
	{ id: 'use', title: 'Checking an address' },
	{ id: 'results', title: 'Reading the results' },
	{ id: 'mailbox', title: 'The mailbox check' },
	{ id: 'verdicts', title: 'Valid, risky, invalid' },
	{ id: 'limits', title: 'What it can’t tell you' },
];

const EmailCheckDocs = () => {
	useHashScroll();
	return (
		<Flex
			direction='column'
			gap={6}
			pb={16}>
			<GuideHeader
				href='/docs/email-check'
				title='Email checker'
				description='How to check an email address before you rely on it.'
				open={{ href: '/email-check', label: 'Open Email checker' }}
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
							The Email checker tells you whether an address could receive mail, without sending it anything. It runs four
							checks, all free:
						</P>
						<Terms
							head={['Check', 'What it verifies']}
							rows={[
								['Email format', 'The address is shaped like one — a name, an @, and a real domain such as example.com.'],
								['Domain resolution', 'The domain exists and points to a server (its A or AAAA records).'],
								['Mail server configuration', 'The domain names the servers that take its mail (its MX records).'],
								['Mailbox (SMTP)', 'The domain’s mail server says it would take mail for this exact address.'],
							]}
						/>
					</Section>

					<Section
						id='use'
						title='Checking an address'>
						<List
							ordered
							items={[
								<>Open Email checker and type or paste an address.</>,
								<>
									The first three checks run by themselves a moment after you stop typing. Press Check, or Enter, to also run the
									mailbox check — it takes a few seconds.
								</>,
								<>Addresses you checked are listed under the result. Click one to check it again.</>,
							]}
						/>
						<P>
							International domains (like <C>bücher.de</C>) work: they’re looked up in their plain-letter form.
						</P>
					</Section>

					<Section
						id='results'
						title='Reading the results'>
						<P>Each check shows its own outcome, a sentence on what it found, and how long the lookup took.</P>
						<Terms
							head={['Outcome', 'Meaning']}
							rows={[
								['Passed', 'All good for this check.'],
								['Warning', 'Not wrong, but unusual — for example, a domain with no MX records.'],
								['Failed', 'This check rules the address out.'],
								['No answer', 'The lookup timed out. Check again in a moment.'],
								['Skipped', 'An earlier check failed, so there was nothing to look up.'],
							]}
						/>
						<P>
							The domain and mail server checks also list the records they found: the domain’s addresses, and its mail servers
							in the order senders try them (lowest number first).
						</P>
					</Section>

					<Section
						id='mailbox'
						title='The mailbox check'>
						<P>
							Press Check and Mint connects to the domain’s mail server and starts an email to the address, then stops before
							sending anything. The server’s reply says whether it would take the mail. Its exact words are shown under the check.
						</P>
						<Terms
							head={['Result', 'Meaning']}
							rows={[
								['Passed', 'The server says the mailbox exists.'],
								['Failed', 'The server says the mailbox doesn’t exist or is disabled.'],
								[
									'Warning (catch-all)',
									'The server accepts any address at this domain, even a made-up one, so its “yes” doesn’t prove this one is real.',
								],
								['No answer', 'The server wouldn’t say: see below.'],
							]}
						/>
						<P>Some servers won’t answer this kind of question at all:</P>
						<List
							items={[
								<>Outlook, Microsoft 365 and Yahoo often refuse it, so their addresses usually show No answer.</>,
								<>Some servers say “try later” to anyone they haven’t seen before. Check again in a few minutes.</>,
								<>If the network blocks port 25, no server can be reached.</>,
							]}
						/>
						<Note>
							No answer never makes an address risky or invalid: the verdict then comes from the first three checks. An answer
							is remembered for 10 minutes, and the mailbox check runs at most 20 times a minute so mail servers don’t start
							refusing Mint.
						</Note>
					</Section>

					<Section
						id='verdicts'
						title='Valid, risky, invalid'>
						<Terms
							head={['Verdict', 'When']}
							rows={[
								['Valid', 'Every check that ran passed.'],
								['Risky', 'Nothing failed, but something gave a warning (like a catch-all server) or a DNS lookup didn’t answer.'],
								[
									'Invalid',
									'Any check failed: a malformed address, a domain that doesn’t exist or accepts no mail, or a mailbox the server says doesn’t exist.',
								],
							]}
						/>
						<Note>
							A domain can publish a “null MX” to say it never accepts mail — <C>example.com</C> does. Addresses there are
							invalid even though the domain exists.
						</Note>
					</Section>

					<Section
						id='limits'
						title='What it can’t tell you'>
						<P>
							Without the mailbox check, these checks only show that mail to the domain has somewhere to go. Even a mailbox that
							passes can be full, ignored, or not belong to a real person, and many servers won’t answer at all.
						</P>
						<Note tone='warn'>
							Only an email that someone confirms proves an address works. Use the checker to catch mistakes, not as proof.
						</Note>
					</Section>
				</Box>
			</Grid>
		</Flex>
	);
};

const EmailCheckDocsPage = () => (
	<DocsShell
		current='/docs/email-check'
		requireLogin>
		<EmailCheckDocs />
	</DocsShell>
);

export default EmailCheckDocsPage;
