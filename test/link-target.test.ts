import assert from "node:assert/strict";
import { test } from "node:test";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { Server } from "../src/contract.ts";
import { destination, type Panel } from "../src/links/target.ts";

const page = new URL("http://localhost:8799/");
const base = "http://127.0.0.1:5182";
const launch = `${base}/start?theme=night`;
const thing = ids.thing("shop", Server);
const shop = { thing, status: { phase: "running", url: launch } };
const other = { thing: ids.thing("shop-2", Server), status: { phase: "running", url: "http://127.0.0.1:5181" } };
const resolve = (href: string, panels: Panel[] = [other, shop]) => destination(href, page, panels);

test("Use the live origin, not the first panel or its launch path; keep the exact clicked location", () => {
	for (const path of [
		"/",
		"/products/42?tab=paid&sort=prix#avis",
		"/?x=1&x=2#id",
		"/a%2Fb/c%20d?q=a+b%20c&v=%23#%40",
		"/#/shop/42",
		"/docs#section",
		"//not-a-host.example/a",
	]) {
		const href = `${base}${path}`;
		for (const name of ["127.0.0.1", "localhost", "LOCALHOST"]) {
			assert.deepEqual(resolve(`http://${name}:5182${path}`), { thing, launch, href });
		}
	}
	assert.deepEqual(resolve(base), { thing, launch, href: `${base}/` });
	assert.equal(resolve("http://localhost:5181/debug")?.thing, other.thing);
});

test("Never claim an unmanaged, ambiguous, stale or non-local server", () => {
	assert.equal(resolve(launch, []), undefined);
	assert.equal(resolve(launch, [shop, { ...shop, thing: other.thing }]), undefined);
	for (const phase of ["idle", "error", "starting", "stopping"]) {
		const stopped = { thing, status: { phase, url: launch } };
		assert.equal(resolve(launch, [stopped]), undefined);
		assert.equal(resolve(launch, [stopped, { ...shop, thing: other.thing }])?.thing, other.thing);
	}
	for (const raw of [
		"",
		"/test",
		"//localhost:5182/",
		"https://127.0.0.1:5182",
		"http://localhost:51820",
		"http://localhost:5183",
		"http://127.0.0.1.example:5182/",
		"http://127.0.0.1:5182@example.org",
		"http://name@127.0.0.1:5182/",
		"http://localhost:5182\\elsewhere",
		"http://dev.localhost:5182/",
		"http://[::1]:5182/",
		"http://10.0.0.1:5182/",
		"http://127.0.0.1:65536/",
		"javascript:void(0)",
	]) {
		assert.equal(resolve(raw), undefined, raw);
	}
	for (const url of ["not a url", "http://localhost:5182", "http://reader@127.0.0.1:5182", "http://127.0.0.1:3000"]) {
		assert.equal(resolve(url, [{ thing, status: { ...shop.status, url } }]), undefined);
	}
	for (const visitor of ["https://pi.example/", "http://10.0.0.1:8799/", base]) {
		assert.equal(destination(launch, new URL(visitor), [shop]), undefined);
	}
});
