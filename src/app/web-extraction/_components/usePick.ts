'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useDispatch, useStore } from 'react-redux';
import { useWebPickMutation, webExtractionApi, WebContentsQuery, WebPick } from '@/components/library';
import { failed } from '../../doc-extraction/_components/KnowledgeList';

/**
 * Tick and untick. The screen changes at once; the saves go one after another, so quick clicks can't overtake each
 * other, and the server's answer then replaces the guess. A save that fails puts back what's really saved.
 */
export const usePick = (id: string) => {
	const dispatch = useDispatch<any>();
	const store = useStore();
	const [save] = useWebPickMutation();
	const queue = useRef<Promise<unknown>>(Promise.resolve());
	const waiting = useRef(0);

	useEffect(() => {
		const warn = (e: BeforeUnloadEvent) => {
			if (waiting.current) e.preventDefault();
		};
		window.addEventListener('beforeunload', warn);
		return () => window.removeEventListener('beforeunload', warn);
	}, []);

	return useCallback(
		(pick: WebPick) => {
			const cached = Object.values((store.getState() as any)[webExtractionApi.reducerPath].queries) as any[];
			const patch = (name: any, arg: any, change: (d: any) => void) => dispatch(webExtractionApi.util.updateQueryData(name, arg, change));
			for (const q of cached) {
				if (!q?.data || q.originalArgs?.id !== id) continue;
				const arg = q.originalArgs;
				if (q.endpointName === 'webContent' && 'page' in pick && arg.page === pick.page)
					patch('webContent', arg, d => {
						d.sections.forEach((s: any) => (s.ticked = 'sections' in pick ? pick.sections.includes(s.id) : pick.on));
						const on = d.sections.filter((s: any) => s.ticked).length;
						d.tick = !on ? '' : on === d.sections.length ? 'all' : 'some';
					});
				else if (q.endpointName === 'webContents') {
					const list = arg as WebContentsQuery;
					// Everything this list shows is what was named, or part of it.
					const covers = !('page' in pick) && 'on' in pick && ['q', 'folder', 'state'].every(k => !(pick as any)[k] || (pick as any)[k] === (list as any)[k]);
					patch('webContents', arg, d => {
						for (const i of d.items) {
							if ('sections' in pick) {
								const page = cached.find(x => x?.endpointName === 'webContent' && x.originalArgs?.id === id && x.originalArgs.page === i._id)?.data;
								if (i._id === pick.page && page) i.tick = !pick.sections.length ? '' : pick.sections.length >= page.sections.length ? 'all' : 'some';
							} else if (i._id === pick.page || (covers && i.words && (!pick.on || !i.duplicateOf))) i.tick = pick.on ? 'all' : '';
						}
						if ('on' in pick && !pick.page) for (const f of d.folders) if (covers || pick.folder === f.path) f.ticked = pick.on ? f.able : 0;
					});
				}
			}
			waiting.current += 1;
			queue.current = queue.current
				.then(() => save({ id, ...pick }).unwrap())
				.catch(e => {
					failed('That couldn’t be saved', e);
					dispatch(webExtractionApi.util.invalidateTags(['web-extraction-picks'] as any));
				})
				.finally(() => (waiting.current -= 1));
		},
		[dispatch, id, save, store]
	);
};
