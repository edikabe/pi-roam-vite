import assert from "node:assert/strict";
import { test } from "node:test";
import { bindAddress, interfaces, migrateProject, NetworkError } from "../src/network.ts";

const ip = (address: string) => ({ address, family: "IPv4", internal: false });
test("offline development requires no network and never shares by default", () => {
	assert.equal(bindAddress({ lan: false }, []), "127.0.0.1");
	assert.equal(
		bindAddress({ lan: false, binding: "test@10.1.1.1" }, interfaces({ test: [ip("10.1.1.1")] })),
		"127.0.0.1",
	);
});
test("arbitrary interface names, multiple private addresses and no automatic fallback", () => {
	const choices = interfaces({
		"usb tether": [ip("192.168.9.9")],
		tun42: [ip("172.16.0.3"), ip("10.1.1.2")],
		public: [ip("203.0.113.1"), ip("172.32.0.1")],
		internal: [{ ...ip("10.1.1.3"), internal: true }],
	});
	assert.equal(choices.length, 3);
	for (const row of choices) assert.equal(bindAddress({ lan: true, binding: row.id }, choices), row.address);
	for (const binding of ["", "0.0.0.0", "tun42@10.1.1.8", "wrong@10.1.1.2", "public@203.0.113.1"])
		assert.throws(() => bindAddress({ lan: true, binding }, choices), NetworkError);
	assert.throws(() => bindAddress({ lan: true, binding: "tun42@10.1.1.2" }, []), NetworkError);
});
test("old panels preserve their folder and port but require explicit network selection", () => {
	for (const lan of [true, false])
		assert.deepEqual(migrateProject({ folder: "/app", port: 5174, lan }, 1), {
			folder: "/app",
			port: 5174,
			lan: false,
		});
});

test("v2 panels migrate to script-aware settings without losing their pinned LAN address", () => {
	for (const row of [
		{ folder: "/app", port: 0, lan: false },
		{ folder: "/app", port: 5174, lan: true, binding: "en0@10.1.1.1" },
		{ folder: "/app", port: 0, lan: false, script: "dev:debug" },
	])
		assert.deepEqual(migrateProject(row, 2), row);
	assert.throws(() => migrateProject({}, 2));
});
