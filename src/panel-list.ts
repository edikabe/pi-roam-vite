import type { SelectionRow, ThingId, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { useAction, useHeldEach, useSelection } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useMemo } from "react";
import { Server } from "./contract.ts";
import { panels } from "./sidebar/model.ts";

const none: readonly SelectionRow<ThingId>[] = [];
export function usePanelRows(workspace: WorkspaceId, screen: string) {
	const list = useSelection(panels, { workspace, screen });
	const action = useAction();
	useEffect(() => {
		if (list.kind === "ready" && list.rows.length && list.moreAfter && !action.pending && !action.error)
			void action.run(list.more);
	}, [list, action]);
	return list.kind === "ready" ? list.rows : none;
}

// A selection is not a grant. Read only the live status, at the panel's own place.
export function usePanelStatuses(rows: readonly SelectionRow<ThingId>[]) {
	const keys = useMemo(() => rows.map(({ parent: workspace, row: thing }) => ({ workspace, thing })), [rows]);
	const holds = useHeldEach(Server.contract, keys, ["status"]);
	return holds.flatMap((hold, i) =>
		hold.kind === "ready" && hold.held.can.read ? [{ ...keys[i], status: hold.held.data.status }] : [],
	);
}
