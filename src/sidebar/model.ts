import { bool, type Static } from "@earendil-works/pi-roam/v1";
import { Server, type Status } from "../contract.ts";
import type { english, Phase } from "../messages.ts";
import { vite } from "../plugin.ts";

export const showStatus = vite.preference<boolean>("sidebar-status", { version: 1, schema: bool(), default: true });

// A viewer-scoped list of panels, including those inside sessions. No folder matching or inherited panels.
export const panels = vite.selection("sidebar-panels", {
	kinds: [Server],
	depth: "everything",
	sort: [{ by: "madeAt", dir: "asc" }],
});

type State = Pick<Static<typeof Status>, "phase" | "url">;
const priority = ["running", "starting", "stopping", "error"] as const satisfies readonly Phase[];

// One mark per session. A second panel's failed start must not hide a live server.
export function indicator(states: readonly State[], t: typeof english) {
	const labels: string[] = [];
	let phase: Phase | undefined;
	for (const key of priority) {
		for (const state of states) {
			if (state.phase !== key) continue;
			phase ??= key;
			const port = key === "running" ? URL.parse(state.url)?.port : undefined;
			labels.push(port ? t("runningOnPort", port) : t(key));
		}
	}
	// A single outline marks the panel when there is no live state or error to report.
	if (!phase && states.some((state) => state.phase === "idle")) {
		phase = "idle";
		labels.push(t("idle"));
	}
	return phase && { phase, label: t("sidebarStatus", labels.join(" · ")) };
}
