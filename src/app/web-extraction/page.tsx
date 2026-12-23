'use client';

import { Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Box, Flex } from '@chakra-ui/react';
import { Globe } from 'lucide-react';
import { Layout } from '@/components/library';
import { PageTitle } from '../hades-ai/_components/shared';
import PageView from './_components/PageView';
import SitesTable from './_components/SitesTable';
import SiteView from './_components/SiteView';
import StartForm from './_components/StartForm';
import { DocLink } from './_components/shared';

/**
 * Hades → Web extraction (super admin): give a website's address and get its audit and everything written on it
 * (backend docs/web-extraction WX-04). `?run=<id>` opens one website and `&page=<id>` one of its pages, so both can be
 * linked to; `&tab`, `&show` and `&issue` keep the list as it was when coming back from a page.
 */

const WebExtraction = () => {
	const router = useRouter();
	const params = useSearchParams();
	const run = params.get('run');
	const page = params.get('page');
	const go = (changes: Record<string, string>) => {
		const next = new URLSearchParams(params.toString());
		Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
		router.push(`/web-extraction?${next}`);
	};
	const open = (id: string) => router.push(`/web-extraction?run=${id}`);

	return (
		<Flex
			direction='column'
			gap={4}
			pt={{ base: 2, md: 4 }}
			pb={10}>
			{run && page ? (
				<PageView
					key={page}
					run={run}
					page={page}
					onBack={() => go({ page: '' })}
					onOpen={id => go({ page: id })}
				/>
			) : run ? (
				<SiteView
					key={run}
					id={run}
					tab={params.get('tab') || 'audit'}
					show={params.get('show') || ''}
					issue={params.get('issue') || ''}
					go={go}
					onBack={() => router.push('/web-extraction')}
				/>
			) : (
				<>
					<Box mb={-4}>
						<PageTitle
							icon={<Globe size={20} />}
							title='Web extraction'>
							Enter a website’s address to check all its pages and keep everything written on them.{' '}
							<DocLink
								section='what'
								label='Read the guide'
							/>
						</PageTitle>
					</Box>
					<StartForm onStarted={r => open(r._id)} />
					<SitesTable onOpen={open} />
				</>
			)}
		</Flex>
	);
};

const WebExtractionPage = () => (
	<Layout
		title='Web extraction'
		path='web-extraction'>
		<Suspense>
			<WebExtraction />
		</Suspense>
	</Layout>
);

export default WebExtractionPage;
