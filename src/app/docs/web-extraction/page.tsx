'use client';

import { Box, Flex, Grid } from '@chakra-ui/react';
import DocsShell from '../_components/DocsShell';
import GuideNav from '../_components/GuideNav';
import GuideHeader from '../_components/GuideHeader';
import { List, Note, P, Section, Terms, useHashScroll } from '../_components/prose';

/**
 * Web extraction, explained. Linked from the page's panels (`/docs/web-extraction#<section>`), in a new tab —
 * rename a section id there too.
 */

const SECTIONS = [
	{ id: 'what', title: 'What it is' },
	{ id: 'start', title: 'Reading a website' },
	{ id: 'sites', title: 'Websites read' },
	{ id: 'audit', title: 'The audit' },
	{ id: 'pages', title: 'Pages and files' },
	{ id: 'page', title: 'One page' },
	{ id: 'details', title: 'Site details' },
	{ id: 'download', title: 'Downloads' },
	{ id: 'again', title: 'Reading it again' },
	{ id: 'limits', title: 'What it can’t read' },
];

const WebExtractionDocs = () => {
	useHashScroll();
	return (
		<Flex
			direction='column'
			gap={6}
			pb={16}>
			<GuideHeader
				href='/docs/web-extraction'
				title='Web extraction'
				description='How to read a whole website, see what’s wrong with it, and keep everything written on it.'
				open={{ href: '/web-extraction', label: 'Open Web extraction' }}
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
							Give Web extraction an address and it opens every page of that website it can find. It checks each page for problems and
							saves the text, tables, contact details and linked files. No AI is used, so nothing is rewritten and it costs no credits.
						</P>
						<P>The text isn’t added to any chatbot yet. Building a knowledge base from it is the next step.</P>
					</Section>

					<Section
						id='start'
						title='Reading a website'>
						<List
							ordered
							items={[
								<>Type the website’s address, like example.com.</>,
								<>Choose the most pages to read, and whether to read the files its pages link to.</>,
								<>Press Read website. It opens by itself and fills in as pages are read. You can leave; it carries on.</>,
							]}
						/>
						<P>
							Pages are found in the website’s sitemap and by following its links. Links to other websites are listed but not opened.
							Another subdomain, such as shop.example.com, counts as another website.
						</P>
						<Terms
							head={['Option', 'What it does']}
							rows={[
								['Read up to', 'Stops after this many pages. The rest are listed as not read.'],
								['Read linked files', 'Also reads PDF, Word, Excel and CSV files the pages link to: up to 50, 20 MB each.'],
								['Follow robots.txt', 'Skips the pages a website asks robots not to open. Turn it off only for a website you’re allowed to read in full.'],
							]}
						/>
						<P>Press Stop to finish early. What was read is kept and checked.</P>
					</Section>

					<Section
						id='sites'
						title='Websites read'>
						<P>
							Every website you’ve read is listed, newest first. Search by name or address, or filter by status. To fix counts the pages with
							the most serious problems. A page with two of them counts twice.
						</P>
					</Section>

					<Section
						id='audit'
						title='The audit'>
						<P>Problems are listed with the most serious first. Press one to see its pages.</P>
						<Terms
							head={['Mark', 'What it means']}
							rows={[
								['Fix', 'Visitors or search engines hit a real problem, such as a broken page or a link to one.'],
								['Improve', 'The page works but could do better, such as a missing description or very little text.'],
								['Note', 'Worth knowing, and often fine as it is.'],
							]}
						/>
						<P>
							Below the problems you’ll see checks on the whole website: a secure connection, robots.txt and the sitemap. If only part of
							the website was read, a page can show “No page links to it” because the page that does wasn’t read.
						</P>
					</Section>

					<Section
						id='pages'
						title='Pages and files'>
						<P>Everything found is listed with what happened to it.</P>
						<Terms
							head={['Result', 'What it means']}
							rows={[
								['Read', 'Opened, checked and saved.'],
								['Redirects', 'Sends visitors to another address.'],
								['Broken', 'Answered with an error, usually 404 (not found).'],
								['Refused', 'The website wouldn’t let the reader in. It may need a login.'],
								['No answer', 'Nothing came back in time.'],
								['Off limits', 'The website’s robots.txt asks robots not to open it.'],
								['Not read', 'Found after the page limit was reached, or after you pressed Stop.'],
								['Not a page', 'Something else, such as an image or a download.'],
								['Unreadable', 'A file that couldn’t be opened.'],
							]}
						/>
						<P>
							Text that repeats on many pages, such as a delivery notice, is kept once under Shared text. Pages that say the same as another
							are marked as copies. That keeps the knowledge base from learning the same thing many times.
						</P>
					</Section>

					<Section
						id='page'
						title='One page'>
						<Terms
							head={['Tab', 'What it shows']}
							rows={[
								['Text', 'What was read, without menus and footers. Greyed text is on many other pages too.'],
								['Markdown', 'The same text with its headings, lists and tables marked.'],
								['Chunks', 'The text cut into the pieces a chatbot will search.'],
								['Links and images', 'Broken links, the pages that link here, links to other websites, and images.'],
								['Data', 'What the page tells search engines, such as a product’s price or a list of questions.'],
							]}
						/>
					</Section>

					<Section
						id='details'
						title='Site details'>
						<P>
							Email addresses, phone numbers, postal addresses, opening hours and social links found on the pages, with how many pages show
							each. Check them before using them: a page can mention someone else’s.
						</P>
					</Section>

					<Section
						id='download'
						title='Downloads'>
						<Terms
							head={['Download', 'What’s in it']}
							rows={[
								['All text', 'The text of every page and file in one Markdown file. Copies are left out.'],
								['Page list', 'A spreadsheet of every address with its result, problems, words and speed.'],
								['JSON', 'Everything, for developers.'],
							]}
						/>
					</Section>

					<Section
						id='again'
						title='Reading it again'>
						<P>
							Press Read again after a website changes, or to try other options. The new reading replaces the old one. If the website can’t be
							opened at all, the old one stays.
						</P>
						<Note tone='warn'>Deleting a website here deletes its audit and everything read from it. It can’t be undone.</Note>
					</Section>

					<Section
						id='limits'
						title='What it can’t read'>
						<List
							items={[
								<>Pages behind a login.</>,
								<>Pages whose text is drawn by JavaScript after they open. They’re marked, so you know what’s missing.</>,
								<>Words inside images and videos.</>,
								<>Websites that block automatic visitors. It says who it is and never pretends to be a person.</>,
								<>More than 3,000 pages of one website.</>,
							]}
						/>
						<P>If a website asks to be read slowly, it is, so it can take much longer.</P>
						<Note>Only read websites you own or are allowed to use. The words on a website belong to whoever wrote them.</Note>
					</Section>
				</Box>
			</Grid>
		</Flex>
	);
};

const WebExtractionDocsPage = () => (
	<DocsShell
		current='/docs/web-extraction'
		requireLogin>
		<WebExtractionDocs />
	</DocsShell>
);

export default WebExtractionDocsPage;
