import type { Static, ThingId } from "@earendil-works/pi-roam/v1";
import type { Status } from "../contract.ts";
import { localProject } from "../island.ts";

export type Panel = { thing: ThingId; status: Pick<Static<typeof Status>, "phase" | "url"> };
export type Destination = { thing: ThingId; launch: string; href: string };

// The runner owns an origin, not just its launch profile's path. Use the actual
// port after fallback, never a setting, a label, or a prefix of another URL.
export function destination(raw: string, page: URL, panels: readonly Panel[]): Destination | undefined {
	if (!/^http:\/\/(?:127\.0\.0\.1|localhost):\d+(?:[/?#]|$)/i.test(raw.trim()) || raw.includes("\\")) return;
	const url = URL.parse(raw);
	if (!url || url.origin === page.origin || url.username || url.password) return;
	// Pi's frame policy permits the runner's IPv4 loopback address, not aliases.
	url.hostname = "127.0.0.1";
	if (!localProject(page, url.href)) return;
	let target: Destination | undefined;
	for (const { thing, status } of panels) {
		if (status.phase !== "running" || URL.parse(status.url)?.origin !== url.origin) continue;
		if (target || !localProject(page, status.url)) return;
		target = { thing, launch: status.url, href: url.href };
	}
	return target;
}
