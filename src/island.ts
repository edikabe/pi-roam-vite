import type { IdOf, WorkspaceId } from "@earendil-works/pi-roam/v1";
import type { RouteShape } from "@earendil-works/pi-roam/v1/web";
import { ports, type Server } from "./contract.ts";
import { previewMode } from "./share.ts";

// The address names an existing panel, never an arbitrary URL. Its live
// status and the current reader's permissions decide what can be displayed.
export type Visit = { workspace: WorkspaceId; thing: IdOf<typeof Server>; visit: string };
const identifier = /^[a-zA-Z0-9_-]{1,128}$/;
export const route: RouteShape<Visit | undefined> = {
	format: (value) => (value ? [value.workspace, value.thing, value.visit] : []),
	parse: (parts) => {
		if (!parts.length) return { value: undefined, inner: [] };
		const [workspace, thing, visit] = parts;
		if (
			parts.length !== 3 ||
			!identifier.test(workspace) ||
			!identifier.test(thing) ||
			!/^\d+$/.test(visit) ||
			visit.length > 32
		)
			return;
		return { value: { workspace: workspace as WorkspaceId, thing: thing as IdOf<typeof Server>, visit }, inner: [] };
	},
};

export function localProject(page: URL, address: string) {
	if (previewMode(page.hostname, false) !== "inline") return false;
	try {
		const url = new URL(address);
		return (
			url.protocol === "http:" &&
			url.hostname === "127.0.0.1" &&
			!url.username &&
			!url.password &&
			ports.includes(Number(url.port)) &&
			url.origin !== page.origin
		);
	} catch {
		return false;
	}
}

export function siteUrl(url: string, demo: boolean, locale?: string) {
	if (!demo) return url;
	const site = new URL(url);
	site.searchParams.set("lang", locale?.startsWith("fr") ? "fr" : "en");
	return site.href;
}
