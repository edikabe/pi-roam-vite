import type { SelectionRow, Static, ThingId, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { createPortal, useAction, useHeldEach, useMessages, useSelection } from "@earendil-works/pi-roam/v1/web";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { useEffect, useMemo } from "react";
import { Server, type Status } from "../contract.ts";
import { messages } from "../messages.ts";
import { vite } from "../plugin.ts";
import { useSessionLinks } from "./links.ts";
import { indicator, panels, showStatus } from "./model.ts";
import styles from "./status.module.css";

type Rail = { root: WorkspaceId };

export function SidebarStatus({ root }: Rail) {
	const [enabled] = usePreference(showStatus);
	return enabled ? <PanelList key={root} root={root} /> : null;
}

const screen = vite.id("sidebar");
function PanelList({ root }: Rail) {
	const list = useSelection(panels, { workspace: root, screen });
	const action = useAction();
	useEffect(() => {
		if (list.kind === "ready" && list.rows.length && list.moreAfter && !action.pending && !action.error)
			void action.run(list.more);
	}, [list, action]);
	return list.kind === "ready" && list.rows.length ? <Indicators rows={list.rows} /> : null;
}

function Indicators({ rows }: { rows: readonly SelectionRow<ThingId>[] }) {
	const { t } = useMessages(messages);
	const { marker, links } = useSessionLinks();
	// Read status only for panels with a visible session. A pinned row and a shortcut share the same hold.
	const visible = useMemo(
		() =>
			rows.filter((row) => links.has(row.parent)).map(({ parent: workspace, row: thing }) => ({ workspace, thing })),
		[rows, links],
	);
	const holds = useHeldEach(Server.contract, visible, ["status"]);
	const sessions = new Map<WorkspaceId, Static<typeof Status>[]>();
	for (const [i, hold] of holds.entries()) {
		if (hold.kind !== "ready" || !hold.held.can.read) continue;
		const { workspace } = visible[i];
		const group = sessions.get(workspace) ?? [];
		group.push(hold.held.data.status);
		sessions.set(workspace, group);
	}
	const badges = [];
	for (const [session, states] of sessions) {
		const mark = indicator(states, t);
		if (!mark) continue;
		const badge = (
			<span
				className={styles.bolt}
				data-vite-status={mark.phase}
				role="img"
				title={mark.label}
				aria-label={mark.label}
			>
				<svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14">
					<path d="M9.6 1 2.8 9h4.5L6 15l7.2-8.5H8.6z" />
				</svg>
			</span>
		);
		for (const [index, link] of (links.get(session) ?? []).entries())
			badges.push(createPortal(badge, link, `${session}:${index}`));
	}
	return (
		<>
			<span ref={marker} hidden />
			{badges}
		</>
	);
}
