import { FC } from 'react';
import { Box, Heading, Stack } from '@chakra-ui/react';
import { useWorkspace } from '../../../tenant/useWorkspace';

/**
 * The top of the sidebar and the phone drawer. Inside a tenant project it is
 * the project's name with MINT smaller on the line under it; otherwise the
 * organization's name (or the panel's own title).
 */
const SidebarBrand: FC<{ title?: string; size?: string; fontSize?: string }> = ({ title, size = 'lg', fontSize }) => {
	const { project } = useWorkspace();

	const heading = (text?: string) => (
		<Heading
			as='span'
			display='block'
			color='sidebar.headerText.light'
			_dark={{ color: 'sidebar.headerText.dark' }}
			size={size as any}
			fontSize={fontSize}
			fontFamily='Bebas Neue'
			fontWeight='400'
			lineHeight='1'
			truncate>
			{text}
		</Heading>
	);

	if (!project?.name) return heading(title);

	return (
		<Stack
			gap='2px'
			minW={0}>
			{heading(project.name)}
			<Box
				as='span'
				fontSize='10px'
				lineHeight='1'
				letterSpacing='0.2em'
				fontWeight='500'
				opacity={0.6}
				color='sidebar.headerText.light'
				_dark={{ color: 'sidebar.headerText.dark' }}>
				MINT
			</Box>
		</Stack>
	);
};

export default SidebarBrand;
