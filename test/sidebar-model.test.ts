import assert from "node:assert/strict";
import { test } from "node:test";
import { createLanguage } from "@earendil-works/pi-roam/v1";
import { readPreferenceValue } from "@earendil-works/pi-roam/v1/preferences";
import { english, messages } from "../src/messages.ts";
import { indicator, showStatus } from "../src/sidebar/model.ts";

const french = messages.in(createLanguage("fr", { catalogs: new Map(), own: new Map(), locales: [] }, () => {}));
const idle = { phase: "idle", url: "" };
const running = { phase: "running", url: "http://127.0.0.1:5182/app?query=private" };

test("personal visibility defaults to on; only a known boolean can disable it", () => {
	assert.equal(showStatus.default, true);
	assert.equal(readPreferenceValue(showStatus, { version: 1, value: false }), false);
	assert.equal(readPreferenceValue(showStatus, { version: 1, value: "false" }), true);
	assert.equal(readPreferenceValue(showStatus, { version: 2, value: false }), true);
});

test("a stopped panel shows one idle mark with no stale port, only as a fallback", () => {
	const unknown = { ...running, phase: "unknown" };
	assert.equal(indicator([], english), undefined);
	assert.equal(indicator([unknown], english), undefined);
	assert.deepEqual(indicator([{ ...running, phase: "idle" }, idle], english), {
		phase: "idle",
		label: "Vite · Stopped",
	});
	assert.deepEqual(indicator([idle, unknown], french), { phase: "idle", label: "Vite · Arrêté" });
});

test("active states and errors take precedence over stopped panels without exposing raw URLs", () => {
	for (const [phase, label] of [
		["starting", "Starting…"],
		["stopping", "Stopping…"],
		["error", "Error"],
	]) {
		assert.deepEqual(indicator([idle, { ...running, phase }], english), { phase, label: `Vite · ${label}` });
	}
	assert.equal(indicator([running], french)?.label, "Vite · En ligne sur le port 5182");
	for (const url of ["", "broken", "http://localhost/"])
		assert.equal(indicator([{ ...running, url }], english)?.label, "Vite · Running");
});

test("one live indicator groups ports and transitions even if another panel failed", () => {
	const states = [
		{ ...idle, phase: "error" },
		idle,
		{ ...idle, phase: "starting" },
		running,
		{ ...running, url: "http://localhost:5173" },
	];
	assert.deepEqual(indicator(states, english), {
		phase: "running",
		label: "Vite · Running on port 5182 · Running on port 5173 · Starting… · Error",
	});
	assert.deepEqual(indicator(states.slice(0, 3), french), { phase: "starting", label: "Vite · Démarrage… · Erreur" });
});
