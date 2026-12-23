'use client';

import { FC, FormEvent, useState } from 'react';
import { Box, Button, Flex, Input } from '@chakra-ui/react';
import { Globe } from 'lucide-react';
import { useWebExtractionStartMutation, WebRun } from '@/components/library';
import { Panel } from '@/components/library/cl';
import { DocLink, Labelled, OptionFields, Options, said } from './shared';

/** An address and how much to read; the website opens at once and fills in as it's read. */
const StartForm: FC<{ onStarted: (run: WebRun) => void }> = ({ onStarted }) => {
	const [start, { isLoading }] = useWebExtractionStartMutation();
	const [url, setUrl] = useState('');
	const [options, setOptions] = useState<Options>({ maxPages: 1000, files: true, robots: true });
	const [error, setError] = useState('');

	const submit = async (e: FormEvent) => {
		e.preventDefault();
		if (isLoading) return;
		if (!url.trim()) return setError('Enter a website’s address, like example.com.');
		try {
			onStarted(await start({ url: url.trim(), ...options }).unwrap());
		} catch (err) {
			setError(said(err, 'Something went wrong. Try again.'));
		}
	};

	return (
		<Panel
			title='Read a website'
			subtitle='Every page is read without AI, so it costs nothing'
			actions={<DocLink section='start' />}>
			<Flex
				as='form'
				onSubmit={submit as any}
				gap={{ base: 4, md: 8 }}
				direction={{ base: 'column', md: 'row' }}>
				<Box flex={1}>
					<Labelled label='Website address'>
						<Flex
							gap={2}
							w='full'
							direction={{ base: 'column', sm: 'row' }}>
							<Input
								size='sm'
								inputMode='url'
								autoCapitalize='none'
								autoCorrect='off'
								spellCheck={false}
								placeholder='example.com'
								value={url}
								aria-invalid={!!error || undefined}
								onChange={e => {
									setUrl(e.target.value);
									setError('');
								}}
							/>
							<Button
								type='submit'
								size='sm'
								flexShrink={0}
								loading={isLoading}
								loadingText='Starting'>
								<Globe size={14} />
								Read website
							</Button>
						</Flex>
					</Labelled>
					{error && (
						<Box
							role='alert'
							mt={2}
							fontSize='sm'
							color='fg.error'>
							{error}
						</Box>
					)}
				</Box>
				<Box w={{ base: 'full', md: '260px' }}>
					<OptionFields
						value={options}
						onChange={setOptions}
					/>
				</Box>
			</Flex>
		</Panel>
	);
};

export default StartForm;
