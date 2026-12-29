import assert from "node:assert/strict";
import { test } from "node:test";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { Server } from "../src/contract.ts";
import { localProject, route, siteUrl } from "../src/island.ts";

test("A project visit names a panel, never a site or a server port", () => {
	const value = { workspace: ids.workspace("global"), thing: ids.thing("panel-1", Server), visit: "459200001" };
	assert.deepEqual(route.parse(route.format(value)), { value, inner: [] });
	assert.deepEqual(route.parse(route.format(undefined)), { value: undefined, inner: [] });
	for (const parts of [
		["a"],
		["a", "b"],
		["a", "b", "1", "x"],
		["", "b", "1"],
		["a", "http://127.0.0.1:5173", "1"],
		["a", "b", "../"],
		["a", "b", "1".repeat(33)],
	])
		assert.equal(route.parse(parts), undefined);
});

test("Only a local Pi reader and the runner's loopback ports qualify for a native view", () => {
	const page = new URL("http://localhost:3000");
	const url = "http://127.0.0.1:5173/debug?theme=night#app";
	assert.ok(localProject(page, url));
	assert.ok(localProject(page, "http://127.0.0.1:5192"));
	assert.equal(localProject(new URL(url), url), false);
	assert.equal(localProject(new URL("https://pi.example.org"), url), false);
	for (const invalid of [
		"",
		"/test",
		"https://127.0.0.1:5173",
		"http://host:5173",
		"http://192.168.0.2:5173",
		"http://127.0.0.1:5193",
		"http://127.0.0.1:5172",
		"http://user@127.0.0.1:5173",
	])
		assert.equal(localProject(page, invalid), false);
});

test("Alto follows the reader's language, regular launch profiles are unchanged", () => {
	const url = "http://127.0.0.1:5173/demo?theme=night&lang=de#route";
	assert.equal(siteUrl(url, false, "fr"), url);
	assert.equal(siteUrl(url, true, "fr-CA"), url.replace("lang=de", "lang=fr"));
	assert.equal(siteUrl(url, true), url.replace("lang=de", "lang=en"));
});
