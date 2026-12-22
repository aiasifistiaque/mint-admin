'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Flex } from '@chakra-ui/react';
import { FileSearch } from 'lucide-react';
import { Layout } from '@/components/library';
import { PageTitle } from '../hades-ai/_components/shared';
import RunsTable from './_components/RunsTable';
import RunView from './_components/RunView';
import Uploader from './_components/Uploader';
import { DocLink } from './_components/shared';

/**
 * Hades → Document extraction (super admin): try the file reader, OCR included, on real files (backend
 * docs/doc-extraction DX-10). `?run=<id>` opens one file, so a result can be linked to.
 */

const DocExtraction = () => {
	const router = useRouter();
	const run = useSearchParams().get('run');
	const open = (id: string) => router.push(`/doc-extraction?run=${id}`);
	const all = () => router.push('/doc-extraction');

	return (
		<Flex
			direction='column'
			gap={4}
			pt={{ base: 2, md: 4 }}
			pb={10}>
			{run ? (
				<RunView
					key={run}
					id={run}
					onBack={all}
				/>
			) : (
				<>
					<Flex direction='column' gap={2} mb={-4}>
						<PageTitle
							icon={<FileSearch size={20} />}
							title='Document extraction'>
							Upload a file to see the text and tables Mint can read from it. <DocLink section='what' label='Read the guide' />
						</PageTitle>
					</Flex>
					<Uploader onUploaded={runs => runs.length === 1 && open(runs[0]._id)} />
					<RunsTable onOpen={open} />
				</>
			)}
		</Flex>
	);
};

const DocExtractionPage = () => (
	<Layout
		title='Document extraction'
		path='doc-extraction'>
		<Suspense>
			<DocExtraction />
		</Suspense>
	</Layout>
);

export default DocExtractionPage;
