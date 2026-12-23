'use client';

import { Box, Flex, Grid } from '@chakra-ui/react';
import DocsShell from '../_components/DocsShell';
import GuideNav from '../_components/GuideNav';
import GuideHeader from '../_components/GuideHeader';
import { List, Note, P, Section, Terms, useHashScroll } from '../_components/prose';

/**
 * Document extraction, explained. Linked from the page's panels (`/docs/doc-extraction#<section>`), in a new tab —
 * rename a section id there too.
 */

const SECTIONS = [
	{ id: 'what', title: 'What it is' },
	{ id: 'upload', title: 'Uploading files' },
	{ id: 'ocr', title: 'Scans and OCR' },
	{ id: 'files', title: 'Files read' },
	{ id: 'result', title: 'Reading the result' },
	{ id: 'chunks', title: 'Chunks' },
	{ id: 'knowledge', title: 'The knowledge base' },
	{ id: 'warnings', title: 'Warnings' },
	{ id: 'rerun', title: 'Reading a file again' },
];

const DocExtractionDocs = () => {
	useHashScroll();
	return (
		<Flex
			direction='column'
			gap={6}
			pb={16}>
			<GuideHeader
				href='/docs/doc-extraction'
				title='Document extraction'
				description='How to read the text and tables in a file, and check what was read.'
				open={{ href: '/doc-extraction', label: 'Open Document extraction' }}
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
							Document extraction reads the text and tables in a file and shows you exactly what it found. No AI is used, so
							nothing is rewritten and reading a file costs no credits. Use it to check how well Mint reads your files.
						</P>
					</Section>

					<Section
						id='upload'
						title='Uploading files'>
						<List
							ordered
							items={[
								<>Choose how to use OCR, and the language of any scans.</>,
								<>Drop your files in the box, or press Choose files. You can upload up to 10 at once, 20 MB each.</>,
								<>One file opens by itself. Several files appear in the list below, where you can open each one.</>,
							]}
						/>
						<P>It reads PDF, Word, Excel, CSV, JSON, plain text, Markdown and images. Files are read one at a time.</P>
					</Section>

					<Section
						id='ocr'
						title='Scans and OCR'>
						<P>OCR reads the words in a picture. A scanned PDF or a photo has no text in it, only a picture, so it needs OCR.</P>
						<Terms
							head={['Use OCR', 'What happens']}
							rows={[
								['Only where there’s no text', 'Images and scanned PDF pages are read with OCR; other pages use the text already in the file. Right for most files.'],
								['Every PDF page', 'OCR reads each page, even ones with text. Try it when a PDF’s text comes out garbled. It’s slower.'],
								['Off', 'Scanned pages and images are skipped, with a warning.'],
							]}
						/>
						<P>
							OCR reads English and Bangla. If a scan is in one language, choose that language: it’s faster and usually more
							accurate.
						</P>
						<Note>
							OCR makes mistakes, mostly with small, faint, tilted or handwritten text. Check names, numbers and prices against the
							original.
						</Note>
					</Section>

					<Section
						id='files'
						title='Files read'>
						<P>
							Every file you upload is listed, newest first. Search by name, or filter by type, by status, or to files with
							warnings. The list updates while files are being read. Click a file to open it.
						</P>
					</Section>

					<Section
						id='result'
						title='Reading the result'>
						<Terms
							head={['Tab', 'What it shows']}
							rows={[
								['Preview', 'What was read, drawn as a document. Text read with OCR says so, with how sure OCR was.'],
								['Text', 'Just the words.'],
								['Markdown', 'The text with its headings, lists and tables marked.'],
								['Tables', 'Each table by itself, with its page or sheet. Download any of them as CSV.'],
								['Chunks', 'The text cut into the pieces a chatbot will search.'],
								['JSON', 'The whole result, for developers.'],
								['Warnings', 'Anything skipped, cut short or guessed.'],
							]}
						/>
						<P>Long files show their first part, with Show more. Copy and Download always take everything.</P>
					</Section>

					<Section
						id='chunks'
						title='Chunks'>
						<P>
							A chatbot doesn’t search a whole file at once. It searches short pieces of up to 1,500 characters. Each piece keeps the
							headings it was under and the page, sheet or rows it came from. If a piece makes sense read alone, a chatbot
							can answer from it.
						</P>
					</Section>

					<Section
						id='knowledge'
						title='The knowledge base'>
						<P>
							When a file has been read, press Build knowledge base. Claude reads the text and writes entries a chatbot can answer
							from. Pick a model and you’ll see the estimated cost before anything is sent. It uses the Anthropic key under Hades →
							Config.
						</P>
						<Terms
							head={['Entry', 'What it is']}
							rows={[
								['Article', 'One topic explained in plain sentences.'],
								['Question', 'Something a customer would ask, with its answer.'],
								['Fact', 'One thing to look up, such as a price, phone number or opening hours.'],
							]}
						/>
						<P>
							Every number, email and link is looked up in the file’s text. Anything that isn’t there is marked. Choose To check to
							see only those, then press It’s correct or delete the entry. Names and wording aren’t checked, so read those yourself.
						</P>
						<P>
							The knowledge is saved with the file on this page. It isn’t added to any chatbot yet. Build again replaces it, and
							reading the file again doesn’t change it until you build again.
						</P>
						<Note tone='warn'>
							If a scan was hard to read, its mistakes can end up in the knowledge, and the number check won’t catch them. Compare it
							with the original.
						</Note>
					</Section>

					<Section
						id='warnings'
						title='Warnings'>
						<P>A warning doesn’t mean reading failed. It tells you what to check. Common ones:</P>
						<Terms
							head={['Warning', 'What to do']}
							rows={[
								['Scanned pages', 'They were read with OCR. Check them against the original.'],
								['Hard to read', 'OCR wasn’t sure. Use a sharper scan if you can.'],
								['No text found', 'The file is empty, or it’s a scan and OCR was off.'],
								['Bijoy converted', 'Bangla typed in Bijoy was changed to Unicode. Check a few words.'],
								['Only the first part was read', 'The file is over a limit. Split it and upload the parts.'],
							]}
						/>
					</Section>

					<Section
						id='rerun'
						title='Reading a file again'>
						<P>
							Open a file and press Read again to try another OCR choice or language, or to use a newer version of the engine. The
							new result replaces the old one, and the page shows how the counts and warnings changed.
						</P>
						<Note tone='warn'>Deleting a file also deletes everything read from it and its knowledge. It can’t be undone.</Note>
					</Section>
				</Box>
			</Grid>
		</Flex>
	);
};

const DocExtractionDocsPage = () => (
	<DocsShell
		current='/docs/doc-extraction'
		requireLogin>
		<DocExtractionDocs />
	</DocsShell>
);

export default DocExtractionDocsPage;
