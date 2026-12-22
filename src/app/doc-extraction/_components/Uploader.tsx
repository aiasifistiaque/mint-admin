'use client';

import { FC, useRef, useState } from 'react';
import { Box, Button, Flex, Text } from '@chakra-ui/react';
import { FileUp } from 'lucide-react';
import { DocOcr, DocRun, useDocExtractionInfoQuery, useDocExtractionUploadMutation } from '@/components/library';
import { Dropdown, Panel } from '@/components/library/cl';
import { toaster } from '@/components/ui/toaster';
import { Labelled } from '../../hades-ai/_components/shared';
import { DocLink, LANG_ITEMS, OCR_ITEMS, plural, said } from './shared';

const ACCEPT = '.pdf,.docx,.doc,.xlsx,.xls,.csv,.tsv,.json,.jsonl,.txt,.md,.png,.jpg,.jpeg,.webp,.tif,.tiff,.bmp,.gif';

/** Drop files (or choose them) and they are read at once with the OCR choice beside them. */
const Uploader: FC<{ onUploaded: (runs: DocRun[]) => void }> = ({ onUploaded }) => {
	const { data: info } = useDocExtractionInfoQuery();
	const [upload, { isLoading }] = useDocExtractionUploadMutation();
	const [ocr, setOcr] = useState<DocOcr>('auto');
	const [langs, setLangs] = useState('eng+ben');
	const [over, setOver] = useState(false);
	const input = useRef<HTMLInputElement>(null);
	const mb = info?.limits.mb || 20;
	const most = info?.limits.files || 10;

	const send = async (list: File[]) => {
		if (!list.length || isLoading) return;
		const fail = (title: string, description?: string) => toaster.create({ type: 'error', title, description });
		if (list.length > most) return fail(`Upload up to ${most} files at once`, `You chose ${list.length}.`);
		const big = list.filter(f => f.size > mb * 1024 * 1024);
		if (big.length) return fail(`Files can be up to ${mb} MB`, big.map(f => f.name).join(', '));
		try {
			const { runs, refused } = await upload({ files: list, ocr, langs }).unwrap();
			refused.forEach(r => fail(`${r.name} wasn’t read`, r.message));
			onUploaded(runs);
		} catch (e) {
			fail('Couldn’t upload', said(e, 'Something went wrong. Try again.'));
		}
	};

	return (
		<Panel
			title='Upload files'
			subtitle='Text and tables are read without AI. Scans and photos are read with OCR.'
			actions={<DocLink section='upload' />}>
			<Flex
				gap={4}
				direction={{ base: 'column', md: 'row' }}>
				<Flex
					flex={1}
					direction='column'
					align='center'
					justify='center'
					gap={2}
					minH='150px'
					px={4}
					py={6}
					textAlign='center'
					borderWidth='1px'
					borderStyle='dashed'
					borderColor={over ? 'fg' : 'border.emphasized'}
					borderRadius='md'
					bg={over ? 'bg.muted' : 'bg.subtle'}
					onDragOver={e => {
						e.preventDefault();
						setOver(true);
					}}
					onDragLeave={e => !e.currentTarget.contains(e.relatedTarget as Node) && setOver(false)}
					onDrop={e => {
						e.preventDefault();
						setOver(false);
						send(Array.from(e.dataTransfer.files));
					}}>
					<Box color='fg.muted'>
						<FileUp size={22} />
					</Box>
					<Text
						fontSize='sm'
						fontWeight='500'>
						Drop files here
					</Text>
					<Button
						size='xs'
						variant='outline'
						loading={isLoading}
						loadingText='Uploading'
						onClick={() => input.current?.click()}>
						Choose files
					</Button>
					<Text
						fontSize='xs'
						color='fg.muted'>
						PDF, Word, Excel, CSV, JSON, text or image. Up to {plural(most, 'file')}, {mb} MB each.
					</Text>
					<input
						ref={input}
						type='file'
						multiple
						hidden
						accept={ACCEPT}
						aria-label='Files to read'
						onChange={e => {
							send(Array.from(e.target.files || []));
							// So the same file can be chosen again.
							e.target.value = '';
						}}
					/>
				</Flex>
				<Flex
					direction='column'
					gap={3}
					w={{ base: 'full', md: '240px' }}>
					<Labelled label='Use OCR'>
						<Dropdown
							value={ocr}
							onChange={v => setOcr(v as DocOcr)}
							items={OCR_ITEMS}
						/>
					</Labelled>
					<Labelled
						label='Language in scans'
						hint='One language is faster and usually more accurate.'>
						<Dropdown
							value={langs}
							onChange={setLangs}
							items={LANG_ITEMS}
							disabled={ocr === 'off'}
						/>
					</Labelled>
					<DocLink
						section='ocr'
						label='About OCR'
					/>
				</Flex>
			</Flex>
		</Panel>
	);
};

export default Uploader;
