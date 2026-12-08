'use client';

import { Flex, Text } from '@chakra-ui/react';
import { MailCheck } from 'lucide-react';
import { Layout } from '@/components/library';
import EmailChecker, { DocLink } from './_components/EmailChecker';

/**
 * Email checker (super admin) — format, A/AAAA and MX checks for one address.
 * The checker itself is in _components/EmailChecker.
 */

const EmailCheckPage = () => (
	<Layout
		title='Email checker'
		path='email-check'>
		<Flex
			direction='column'
			gap={2}
			pt={{ base: 2, md: 4 }}
			pb={10}
			maxW='760px'>
			<Flex
				align='center'
				gap={2}>
				<MailCheck size={20} />
				<Text
					as='h1'
					fontSize='xl'
					fontWeight='600'
					letterSpacing='-0.01em'>
					Email checker
				</Text>
			</Flex>
			<Text
				fontSize='sm'
				color='fg.muted'
				mb={4}>
				Check whether an email address is well formed and whether its domain can receive mail: format, domain lookup (A/AAAA)
				and mail servers (MX). <DocLink section='what' label='Read the guide' />
			</Text>
			<EmailChecker />
		</Flex>
	</Layout>
);

export default EmailCheckPage;
