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
							The Email checker tells you whether an address could receive mail, without sending it anything. It runs three
							checks, all free:
						</P>
						<Terms
							head={['Check', 'What it verifies']}
							rows={[
								['Email format', 'The address is shaped like one — a name, an @, and a real domain such as example.com.'],
								['Domain resolution', 'The domain exists and points to a server (its A or AAAA records).'],
								['Mail server configuration', 'The domain names the servers that take its mail (its MX records).'],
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
								<>It checks by itself a moment after you stop typing. Press Enter, or Check, to check right away.</>,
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
						id='verdicts'
						title='Valid, risky, invalid'>
						<Terms
							head={['Verdict', 'When']}
							rows={[
								['Valid', 'All three checks passed.'],
								['Risky', 'Nothing failed, but something gave a warning or didn’t answer.'],
								['Invalid', 'Any check failed: a malformed address, a domain that doesn’t exist, or one that accepts no mail.'],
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
							These checks show that mail to the domain has somewhere to go. They can’t tell whether this exact mailbox exists,
							whether it’s full, or whether it belongs to a real person.
						</P>
						<Note tone='warn'>
							A “Valid” address at a real domain can still bounce if the name before the @ is wrong. Only an email that someone
							confirms proves an address works.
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
