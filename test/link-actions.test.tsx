import assert from "node:assert/strict";
import { test } from "node:test";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import type { SessionSide } from "@earendil-works/pi-roam/v1/web/transcript";
import { Server } from "../src/contract.ts";
import { listen } from "../src/links/chat.tsx";
import { navigation } from "../src/links/navigation.ts";

const thing = ids.thing("app", Server);
const launch = "http://127.0.0.1:5175";
const panel = { thing, status: { phase: "running", url: launch } };
const href = `${launch}/settings/users?id=4#name`;

test("A plain click inside the right Coding frame reaches Vite before a Web pane; other gestures stay native", () => {
	const frame = document.createElement("section");
	frame.dataset.codingSession = "test";
	frame.innerHTML =
		'<div data-coding-area=""><section data-transcript=""><a target="_blank"><b>Settings</b></a></section></div>';
	const anchor = frame.querySelector("a");
	const text = frame.querySelector("b");
	assert.ok(anchor && text);
	anchor.href = href;
	const calls: unknown[] = [];
	const side: SessionSide = { area: "first", open: (id: unknown) => calls.push(id) };
	const clean = listen(frame, side, [panel], new URL("http://localhost:7890"));
	const click = (options: MouseEventInit = {}, type = "click", consumed = false) => {
		const e = new MouseEvent(type, { bubbles: true, cancelable: true, ...options });
		if (consumed) e.preventDefault();
		// Observe the event where Prism does; suppress navigation in the test only.
		let claimed = false;
		text.parentElement?.addEventListener(
			type,
			(event) => {
				claimed = event.defaultPrevented;
				event.preventDefault();
			},
			{ once: true },
		);
		text.dispatchEvent(e);
		return claimed;
	};
	for (const gesture of [
		{ button: 1 },
		{ button: 2 },
		{ metaKey: true },
		{ ctrlKey: true },
		{ altKey: true },
		{ shiftKey: true },
	]) {
		assert.equal(click(gesture), false);
	}
	click({}, "click", true);
	assert.equal(click({}, "contextmenu"), false);
	for (const [name, value] of [
		["download", ""],
		["data-prism-external", ""],
		["data-vite-project", "island"],
		["role", "button"],
		["target", "another"],
	]) {
		anchor.setAttribute(name, value);
		assert.equal(click(), false, name);
		anchor.removeAttribute(name);
	}
	anchor.href = "http://localhost:5176/other";
	assert.equal(click(), false);
	anchor.href = href;
	const container = anchor.parentElement;
	assert.ok(container);
	container.dataset.codingSession = "nested";
	assert.equal(click(), false);
	delete container.dataset.codingSession;
	assert.deepEqual(calls, []);
	assert.equal(click(), true);
	assert.deepEqual(calls, [thing]);
	assert.equal(navigation(side).get(thing)?.href, href);
	clean();
	assert.equal(click(), false);
	assert.deepEqual(calls, [thing]);
});

test("Routes are temporary, isolated by session area and panel, forgotten on stop, permission loss or port change", () => {
	const side = { area: "a", open: () => {} };
	const scope = navigation(side);
	const other = ids.thing("other", Server);
	let count = 0;
	const unsubscribe = scope.subscribe(() => count++);
	for (const rows of [
		[],
		[{ thing, status: { phase: "idle", url: launch } }],
		[{ thing, status: { phase: "running", url: "http://127.0.0.1:5176" } }],
	]) {
		scope.visit({ thing, launch, href });
		scope.reconcile([panel]);
		assert.equal(scope.get(thing)?.href, href);
		assert.equal(scope.get(other), undefined);
		assert.equal(navigation({ ...side, area: "b" }).get(thing), undefined);
		scope.reconcile(rows);
		scope.reconcile([panel]);
		assert.equal(scope.get(thing), undefined);
	}
	assert.equal(count, 6);
	unsubscribe();
	scope.visit({ thing, launch, href });
	scope.reset(thing);
	assert.equal(scope.get(thing), undefined);
	assert.equal(count, 6);
});
