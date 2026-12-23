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
	{ id: 'choose', title: 'Choosing what to use' },
	{ id: 'generate', title: 'Generating the knowledge base' },
	{ id: 'knowledge', title: 'The knowledge base' },
	{ id: 'audit', title: 'SEO audit' },
	{ id: 'pages', title: 'Every address' },
	{ id: 'page', title: 'One page in the audit' },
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
				description='How to read a whole website, choose what matters on it, and have AI write a knowledge base from that.'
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
							Give Web extraction an address and it opens every page of that website it can find and lists them with everything written on
							them. You select the pages and sections that matter, and Claude writes a knowledge base from those.
						</P>
						<P>
							Reading a website uses no AI and costs nothing. Only generating the knowledge base does, and you see the cost first. It also
							checks every page for problems, under SEO audit.
						</P>
						<Note>The knowledge base isn’t connected to a chatbot yet.</Note>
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
						id='choose'
						title='Choosing what to use'>
						<P>
							Contents lists every page with text. Open one to read it, cut into sections at its headings. Tick a page to use all of it, or tick
							single sections. Nothing is ticked at the start.
						</P>
						<Terms
							head={['In the list', 'What it means']}
							rows={[
								['A folder, like /product/…', 'Five or more pages under the same address. Its tick selects them all.'],
								['Files', 'PDF, Word, Excel and CSV files the pages link to.'],
								['Text on many pages', 'Text that repeats across the website, such as an address or a delivery notice. It’s kept once here instead of on each page.'],
								['Some text may be missing', 'Part of the page is loaded by JavaScript after it opens, so it couldn’t be read. Check the page before you rely on it.'],
								['Same text as another page', 'A copy. Select all leaves copies out; you can still tick one yourself.'],
							]}
						/>
						<P>
							Search looks in titles, addresses and the text itself. Select all then ticks everything the search found, on every screen of the
							list. Ticks are saved as you make them.
						</P>
					</Section>

					<Section
						id='generate'
						title='Generating the knowledge base'>
						<List
							ordered
							items={[
								<>Tick what you want. The bar at the bottom shows how many pages and words that is.</>,
								<>Press Generate knowledge base. It says what will be written and what it’s likely to cost.</>,
								<>Choose a model and confirm. You can leave the page; it carries on.</>,
							]}
						/>
						<P>
							A website has one knowledge base, and your ticks say what’s in it. When you change them and press Update knowledge base, only new
							and changed pages are written. Pages you unticked are taken out, and the rest stay as they are.
						</P>
						<P>
							The old entries stay until the new ones are all written. If something goes wrong, or you press Stop, nothing changes, though the
							parts already written are still charged.
						</P>
						<Note>
							Only the text you ticked is sent to Anthropic, with the key under Hades → Config. One go can use up to 2,000,000 characters.
						</Note>
					</Section>

					<Section
						id='knowledge'
						title='The knowledge base'>
						<Terms
							head={['Kind', 'What it is']}
							rows={[
								['Article', 'One topic explained in plain sentences.'],
								['Question', 'Something a customer would ask, with its answer.'],
								['Fact', 'One short thing to look up, such as a price, phone number or address.'],
							]}
						/>
						<P>
							Every entry links to the page it came from. AI can make mistakes, so numbers, emails and links that aren’t on that page are
							marked. Filter by To check, compare them with the page, then press It’s correct or delete the entry.
						</P>
						<P>
							A deleted entry can come back when its page is written again. To keep something out, untick its section. Write all again rewrites
							every ticked page, for example with a better model.
						</P>
					</Section>

					<Section
						id='chat'
						title='Trying it in the chat'>
						<P>
							Open Chat and ask what a visitor would ask. It answers only from this website’s knowledge base. When the answer isn’t there, it
							says so, so you can see what’s missing.
						</P>
						<List
							items={[
								<>Under an answer, press From … entries to read what it used and open the page each one came from.</>,
								<>A number, email or link that isn’t in the knowledge base is marked. Check it before you trust the answer.</>,
								<>If an answer is wrong, fix its source: delete the entry, or change your ticks and update the knowledge base.</>,
								<>Choose another model to compare answers. Press New chat to start over.</>,
							]}
						/>
						<P>
							The whole knowledge base is sent with each question. If it’s very large, it’s searched first and only the entries that match are
							sent. What the chat has cost so far is shown below it.
						</P>
						<Note>The chat is for trying things out. It isn’t saved, visitors can’t see it, and leaving the page clears it.</Note>
					</Section>

					<Section
						id='audit'
						title='SEO audit'>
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
						title='Every address'>
						<P>Below the problems, everything found is listed with what happened to it. Open one to see its text, links, images and data.</P>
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
							are marked as copies.
						</P>
					</Section>

					<Section
						id='page'
						title='One page in the audit'>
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
						<P>
							Your ticks and the knowledge base stay. Pages whose ticked text changed are marked, so Update knowledge base writes only those.
							Pages no longer on the website are taken out at the next update. A page that couldn’t be opened this time keeps its entries. New
							pages aren’t ticked for you.
						</P>
						<Note tone='warn'>Deleting a website here deletes everything read from it, its knowledge base and its audit. It can’t be undone.</Note>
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
