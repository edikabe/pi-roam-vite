export function liveLink(binding: string | undefined, url: string) {
	const address = binding?.split("@").pop();
	return Boolean(address && address !== "127.0.0.1" && url.startsWith(`http://${address}:`));
}

// Prefer Wi-Fi on a Mac; never pick an arbitrary tunnel or bridge.
export function preferred(rows: { name: string; id: string }[]) {
	const candidates = rows.filter((n) => /^(en0|wl\w+)$/.test(n.name));
	if (candidates.length === 1) return candidates[0]?.id;
	const wired = rows.filter((n) => /^(en\w+|eth\d+)$/.test(n.name));
	return wired.length === 1 ? wired[0]?.id : undefined;
}

// A viewer’s localhost belongs to the viewer, not necessarily the Pi server.
export function previewMode(hostname: string, shared: boolean) {
	const host = hostname.toLowerCase().replace(/\.$/, "");
	const loopback =
		host === "localhost" ||
		host.endsWith(".localhost") ||
		host === "[::1]" ||
		host === "::1" ||
		/^127(?:\.\d{1,3}){3}$/.test(host);
	return loopback ? "inline" : shared ? "external" : "offline";
}
