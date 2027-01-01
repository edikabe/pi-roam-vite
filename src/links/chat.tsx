import type { SessionId, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { useLocate } from "@earendil-works/pi-roam/v1/web";
import { type SessionSide, useSessionSide } from "@earendil-works/pi-roam/v1/web/transcript";
import { useLayoutEffect, useRef } from "react";
import { usePanelRows, usePanelStatuses } from "../panel-list.ts";
import { vite } from "../plugin.ts";
import { previewMode } from "../share.ts";
import { navigation } from "./navigation.ts";
import { destination, type Panel } from "./target.ts";

export function ChatLinks({ session }: { session: SessionId }) {
	const side = useSessionSide();
	if (!side || previewMode(location.hostname, false) !== "inline") return null;
	return <ProjectLinks session={session} side={side} />;
}

function ProjectLinks({ session, side }: { session: SessionId; side: SessionSide }) {
	const place = useLocate({ kind: "workspace", workspace: session });
	if (place.kind !== "ready") return null;
	const project = place.path.findLast((row) => row.kind === Project.name);
	const root = project?.present ? project.workspace : session;
	return <Links key={root} root={root} side={side} />;
}

const screen = vite.id("chat-links");
function Links({ root, side }: { root: WorkspaceId; side: SessionSide }) {
	const marker = useRef<HTMLSpanElement>(null);
	const rows = usePanelRows(root, screen);
	const panels = usePanelStatuses(rows);
	useLayoutEffect(() => {
		const frame = marker.current?.closest("[data-coding-session]");
		const routes = navigation(side);
		routes.reconcile(panels);
		if (!(frame instanceof HTMLElement) || !panels.some((p) => p.status.phase === "running")) return;
		return listen(frame, side, panels, new URL(location.href));
	}, [panels, side]);
	return <span hidden ref={marker} />;
}

export function listen(frame: HTMLElement, side: SessionSide, panels: readonly Panel[], page: URL) {
	function follow(e: MouseEvent) {
		if (!e.cancelable || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey)
			return;
		const link = e.target instanceof Element ? e.target.closest("a[href]") : null;
		if (
			!(link instanceof HTMLAnchorElement) ||
			link.closest("[data-coding-session]") !== frame ||
			!link.closest("[data-coding-area]") ||
			(link.target && !/^_(blank|self)$/i.test(link.target)) ||
			link.isContentEditable ||
			link.matches("[download], [data-prism-external], [data-vite-project], [role=button]")
		)
			return;
		const target = destination(link.getAttribute("href") ?? "", page, panels);
		if (!target) return;
		e.preventDefault();
		navigation(side).visit(target);
		side.open(target.thing);
	}
	// Prism checks defaultPrevented while bubbling inside this frame.
	frame.addEventListener("click", follow, true);
	return () => frame.removeEventListener("click", follow, true);
}
