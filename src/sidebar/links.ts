import { useLayoutEffect, useRef, useState } from "react";

// Coding owns session rows. Add a sibling to the name inside the existing link, never replace
// the row, its mark or its menu. Pulse reuses Coding rows; Tuning also has bookmark links.
const rows = ':is([data-coding-item-of="session"], [data-coding-pinned-item]) a[data-coding-row]';
const bookmarks = "[data-tuning-bookmark-session][data-tuning-bookmark] > a";
const anchors = "a[data-coding-row], [data-tuning-bookmark-session] > a";

type Links = Map<string, HTMLAnchorElement[]>;

export function useSessionLinks() {
	const marker = useRef<HTMLSpanElement>(null);
	const [links, setLinks] = useState<Links>(new Map());
	useLayoutEffect(() => {
		const tree = marker.current?.closest("[data-coding-rail]")?.querySelector("[data-coding-browse]");
		if (!tree) return;
		const refresh = () => {
			const next: Links = new Map();
			for (const link of tree.querySelectorAll<HTMLAnchorElement>(`${rows}, ${bookmarks}`)) {
				const id = link.dataset.codingRow ?? link.parentElement?.dataset.tuningBookmark;
				if (!id) continue;
				const group = next.get(id) ?? [];
				group.push(link);
				next.set(id, group);
			}
			setLinks(next);
		};
		// Folds and pins replace links. Changes to clocks, native marks or our own badges don't.
		const affectsLinks = (node: Node) =>
			node instanceof Element && (node.matches(anchors) || node.querySelector(anchors));
		const observer = new MutationObserver((changes) => {
			if (changes.some((c) => c.type === "attributes" || [...c.addedNodes, ...c.removedNodes].some(affectsLinks)))
				refresh();
		});
		observer.observe(tree, {
			subtree: true,
			childList: true,
			attributeFilter: [
				"data-coding-row",
				"data-coding-item-of",
				"data-coding-pinned-item",
				"data-tuning-bookmark",
				"data-tuning-bookmark-session",
			],
		});
		refresh();
		return () => observer.disconnect();
	}, []);
	return { marker, links };
}
