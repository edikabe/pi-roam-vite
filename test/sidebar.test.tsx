import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { type TestContext, test } from "node:test";
import { constant, BACKGROUND_CONTEXT as context, type ThingId } from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { pageStandIns, standIn, standInValue } from "@earendil-works/pi-roam/v1/testing/page";
import { waitFor } from "@testing-library/dom";
import { empty, Server } from "../src/contract.ts";
import { panels, showStatus } from "../src/sidebar/model.ts";
import { VitePreferences } from "../src/sidebar/preferences.tsx";
import { SidebarStatus } from "../src/sidebar/status.tsx";
import viteWeb from "../src/web.tsx";

const pi = ids.workspace("pi");
const first = ids.session("first");
const second = ids.session("second");
const panel = (key: string) => ({ thing: ids.thing(key, Server), name: "Shop", kind: Server.name, ticks: ["read"] });
const primary = panel("primary");
const extra = panel("extra");
const other = panel("other");
const idle = { phase: "idle", detail: "", url: "", lanUrl: "" };
const running = {
	...idle,
	phase: "running",
	url: "http://127.0.0.1:5175/private",
	lanUrl: "http://192.0.2.1:5175/private",
};

async function setup(t: TestContext, paged = false) {
	const status = standInValue(idle);
	const opened = new Set<ThingId>();
	const hidden = Array.from({ length: paged ? 51 : 0 }, (_, i) => panel(`hidden-${i}`));
	const rows = [...hidden, primary, extra, other].map((p) => p.thing);
	const page = await pageStandIns(
		{
			tree: {
				workspace: pi,
				kind: ids.kind("pi.things.pi"),
				name: "Pi",
				things: hidden,
				children: [
					{ workspace: first, kind: SessionWorkspace.name, name: "Shop", things: [primary, extra] },
					{ workspace: second, kind: SessionWorkspace.name, name: "Shop", things: [other] },
				],
			},
			selections: [{ selection: panels, workspace: pi, rows }],
			serve: [
				standIn(Server, ({ self, thing }) => {
					opened.add(thing);
					return {
						status: () => (thing === primary.thing ? status.watch(self) : constant(running)),
						config: () => constant(empty),
						isDemo: () => constant(false),
						instances: async () => ({ servers: [] }),
						networks: async () => ({ interfaces: [] }),
						scripts: async () => ({ scripts: [] }),
						configure: async () => null,
						target: async () => ({ folder: "", session: "", branch: "", startedAt: 0, auto: false }),
						launchTarget: async () => null,
						start: async () => null,
						demo: async () => null,
						launch: async () => null,
						restart: async () => null,
						stop: async () => null,
						share: async () => null,
						operate: async () => null,
					};
				}),
			],
			builtIns: ["things", "transcript", "mentions", "preferences", "coding"],
			facets: [{ name: "edikabe.vite", facet: viteWeb }],
		},
		context,
	);
	t.after(async () => {
		await page.close(context);
		assert.deepEqual(page.errors, []);
	});
	page.render(
		<>
			<nav data-coding-rail={pi}>
				<SidebarStatus root={pi} />
				<div data-coding-browse="">
					<div data-coding-item-of="session">
						<a href="#first" data-coding-row={first}>
							<span data-coding-row-name="">Shop</span>
						</a>
						<span data-coding-status="">Unread</span>
					</div>
					<div data-coding-item-of="place">
						<a href="#place" data-coding-row={pi}>
							Shop
						</a>
					</div>
				</div>
			</nav>
			<VitePreferences />
		</>,
	);
	return { page, opened, status };
}

const bolt = (label: string) => ({ name: `Vite · ${label}` });

test("visible sessions only, beyond the first page, with one badge, live updates and access loss", async (t) => {
	const { page, status, opened } = await setup(t, true);
	const { screen, behavior } = page;
	const mark = await screen.findByRole("img", bolt("Running on port 5175"));
	assert.equal(mark.closest("a")?.getAttribute("href"), "#first");
	assert.equal(mark.title, mark.getAttribute("aria-label"));
	assert.deepEqual(opened, new Set([primary.thing, extra.thing]));
	status.set({ ...idle, phase: "error" });
	assert.equal(await screen.findByRole("img", bolt("Running on port 5175 · Error")), mark);
	behavior.setTicks(extra.thing, []);
	await screen.findByRole("img", bolt("Error"));
	for (const [phase, label] of [
		["starting", "Starting…"],
		["running", "Running on port 5175"],
		["stopping", "Stopping…"],
	]) {
		status.set({ ...running, phase });
		await screen.findByRole("img", bolt(label));
	}
	status.set(idle);
	assert.equal(await screen.findByRole("img", bolt("Stopped")), mark);
	assert.ok(screen.getByText("Unread"));
	status.set(running);
	await screen.findByRole("img", bolt("Running on port 5175"));
	behavior.setRows(panels, pi, []);
	await waitFor(() => assert.ok(!screen.queryByRole("img")));
});

test("a never-started panel follows the locale, visibility setting and read access", async (t) => {
	const { page } = await setup(t);
	const { screen, behavior } = page;
	behavior.setRows(panels, pi, [primary.thing]);
	const mark = await screen.findByRole("img", bolt("Stopped"));
	assert.equal(mark.dataset.viteStatus, "idle");
	assert.equal(mark.title, "Vite · Stopped");
	behavior.setLanguage("fr");
	assert.equal(await screen.findByRole("img", bolt("Arrêté")), mark);
	assert.equal(mark.title, "Vite · Arrêté");
	await page.user.click(screen.getByRole("switch"));
	await waitFor(() => assert.ok(!screen.queryByRole("img")));
	await page.user.click(screen.getByRole("switch"));
	await screen.findByRole("img", bolt("Arrêté"));
	behavior.setLanguage("en");
	await screen.findByRole("img", bolt("Stopped"));
	behavior.setTicks(primary.thing, []);
	await waitFor(() => assert.ok(!screen.queryByRole("img")));
	assert.ok(!page.log.calls.some((c) => c.contract === Server.name));
});

test("only links with a Vite indicator use the end of the name column", async (t) => {
	const { page, status } = await setup(t);
	// The page harness maps CSS module classes to their names without loading the stylesheet.
	const style = document.createElement("style");
	style.textContent = await readFile(new URL("../src/sidebar/status.module.css", import.meta.url), "utf8");
	document.head.append(style);
	t.after(() => style.remove());

	const mark = await page.screen.findByRole("img", bolt("Running on port 5175"));
	const link = mark.closest("a");
	assert.ok(link);
	const other = document.querySelector('a[href="#place"]');
	assert.ok(other);
	assert.equal(window.getComputedStyle(link).justifySelf, "stretch");
	assert.equal(window.getComputedStyle(mark).marginInlineStart, "auto");
	assert.notEqual(window.getComputedStyle(other).justifySelf, "stretch");

	const svg = mark.querySelector("svg");
	assert.ok(svg);
	assert.equal(window.getComputedStyle(svg).fill.toLowerCase(), "currentcolor");
	page.behavior.setRows(panels, pi, [primary.thing]);
	await page.screen.findByRole("img", bolt("Stopped"));
	assert.equal(window.getComputedStyle(svg).fill, "none");
	assert.equal(window.getComputedStyle(link).justifySelf, "stretch");
	assert.equal(window.getComputedStyle(mark).marginInlineStart, "auto");
	status.set(running);
	await page.screen.findByRole("img", bolt("Running on port 5175"));
	assert.equal(window.getComputedStyle(svg).fill.toLowerCase(), "currentcolor");

	await page.user.click(page.screen.getByRole("switch"));
	await waitFor(() => assert.ok(!mark.isConnected));
	assert.notEqual(window.getComputedStyle(link).justifySelf, "stretch");
});

test("the personal switch removes all indicators and tracks language changes without controlling Vite", async (t) => {
	const { page } = await setup(t);
	const { screen, behavior } = page;
	const mark = await screen.findByRole("img", bolt("Running on port 5175"));
	const toggle = screen.getByRole("switch", { name: /Show server status in the sidebar/, checked: true });
	behavior.setLanguage("fr");
	assert.equal(await screen.findByRole("img", bolt("En ligne sur le port 5175")), mark);
	assert.equal(screen.getByRole("switch", { name: /Afficher l’état du serveur/ }), toggle);
	await page.user.click(toggle);
	await waitFor(() => assert.ok(!screen.queryByRole("img")));
	assert.equal(toggle.getAttribute("aria-checked"), "false");
	behavior.setPreference(showStatus, true);
	await screen.findByRole("img", bolt("En ligne sur le port 5175"));
	assert.ok(!page.log.calls.some((c) => c.contract === Server.name));
});

test("pins, duplicates, folded rows and reused links follow session IDs, not matching names", async (t) => {
	const { page } = await setup(t);
	const { screen, behavior } = page;
	const mark = await screen.findByRole("img", bolt("Running on port 5175"));
	const row = mark.closest("a")?.parentElement;
	assert.ok(row?.parentElement);
	const pinned = document.createElement("div");
	pinned.dataset.codingPinnedItem = first;
	const link = document.createElement("a");
	link.dataset.codingRow = first;
	link.href = "#first";
	pinned.append(link);
	row.parentElement.append(pinned);
	await waitFor(() => assert.equal(screen.getAllByRole("img").length, 2));
	row.remove();
	await waitFor(() => assert.ok(screen.getByRole("img").closest("a") === link));
	behavior.setRows(panels, pi, [other.thing]);
	await waitFor(() => assert.ok(!screen.queryByRole("img")));
	pinned.dataset.codingPinnedItem = second;
	link.dataset.codingRow = second;
	link.href = "#second";
	await waitFor(() => assert.ok(screen.getByRole("img").closest("a") === link));
	link.dataset.codingRow = first;
	await waitFor(() => assert.ok(!screen.queryByRole("img")));
	const bookmark = document.createElement("a");
	pinned.dataset.tuningBookmarkSession = "true";
	pinned.dataset.tuningBookmark = second;
	pinned.replaceChildren(bookmark);
	await waitFor(() => assert.ok(screen.getByRole("img").closest("a") === bookmark));
});
