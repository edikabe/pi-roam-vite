import assert from "node:assert/strict";
import { test } from "node:test";
import { liveLink, preferred, previewMode } from "../src/share.ts";

test("QR and copy require the active LAN URL and never use a stale or loopback link", () => {
	const binding = "en0@192.168.1.12";
	for (const url of ["", "http://127.0.0.1:5173", "http://192.168.1.123:5173", "http://localhost:5173"])
		assert.equal(liveLink(binding, url), false);
	assert.equal(liveLink(undefined, "http://127.0.0.1:5173"), false);
	assert.equal(liveLink(binding, "http://192.168.1.12:5191"), true);
});

test("prefer Wi-Fi over Ethernet and VPN; never guess between ambiguous addresses", () => {
	const wifi = { name: "en0", id: "en0@10.0.0.1" },
		lan = { name: "en7", id: "en7@10.1.1.1" },
		vpn = { name: "utun10", id: "utun10@10.0.0.7" };
	assert.equal(preferred([lan, vpn, wifi]), wifi.id);
	assert.equal(preferred([vpn, lan]), lan.id);
	assert.equal(preferred([vpn]), undefined);
	assert.equal(preferred([wifi, { ...wifi, id: "en0@10.0.0.2" }]), undefined);
});

test("only loopback embeds Vite; remote clients get a link or the sharing prompt", () => {
	for (const host of ["localhost", "localhost.", "127.0.0.1", "[::1]", "pi.localhost"]) {
		assert.equal(previewMode(host, true), "inline");
		assert.equal(previewMode(host, false), "inline");
	}
	for (const host of ["192.168.1.12", "mac.local", "pi.example.org", "127.0.0.1.example.org"]) {
		assert.equal(previewMode(host, true), "external");
		assert.equal(previewMode(host, false), "offline");
	}
});
