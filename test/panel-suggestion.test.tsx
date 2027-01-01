import assert from "node:assert/strict";
import { type TestContext, test } from "node:test";
import { allow, constant, BACKGROUND_CONTEXT as context, type ThingId } from "@earendil-works/pi-roam/v1";
import { Machine, ThisDevice } from "@earendil-works/pi-roam/v1/environments";
import type { Location } from "@earendil-works/pi-roam/v1/harness";
import { AgentKind, SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { ids, ROOT_CONVERSATION } from "@earendil-works/pi-roam/v1/testing";
import { pageStandIns, standIn, standInValue } from "@earendil-works/pi-roam/v1/testing/page";
import { Composer, SessionSideProvider } from "@earendil-works/pi-roam/v1/web/transcript";
import { waitFor } from "@testing-library/dom";
import { Server } from "../src/contract.ts";
import { composerFor } from "../src/delivery.tsx";
import { Discovery } from "../src/discovery.ts";
import { denied } from "../src/messages.ts";
import { PanelSuggestion } from "../src/panel-suggestion.tsx";
import viteWeb from "../src/web.tsx";

const pi = ids.workspace("pi");
const session = ids.session("session");
const machine = ids.thing("device", Machine);
const location = { machine, folder: ids.folder("/apps/shop") };
const agent = { thing: ids.thing("agent", AgentKind), kind: AgentKind.name, name: "Agent", ticks: ["read", "send"] };
const panel = { thing: ids.thing("panel", Server), kind: Server.name, name: "My Vite", ticks: ["read"] };
const where = { workspace: session, session, conversation: ROOT_CONVERSATION };

async function setup(
	t: TestContext,
	detect: (loc: Location) => Promise<boolean>,
	create: () => Promise<{ thing: ThingId }>,
) {
	const current = standInValue<Location | null>(location);
	const noRows = constant({ rows: [], moreAfter: false });
	const opened: unknown[] = [];
	const made: unknown[] = [];
	const page = await pageStandIns(
		{
			tree: {
				workspace: pi,
				kind: ids.kind("pi.things.pi"),
				name: "Root",
				things: [
					{
						thing: machine,
						kind: ThisDevice.name,
						implements: Machine.name,
						name: "Device",
						ticks: ["read", "use"],
					},
				],
				children: [
					{ workspace: session, kind: SessionWorkspace.name, name: "Shop", makes: [Server.name], things: [agent] },
				],
			},
			serve: [
				standIn(AgentKind, ({ self }) => ({
					main: constant(ROOT_CONVERSATION),
					model: constant(null),
					location: current.watch(self),
					settings: noRows,
					conversations: noRows,
					subagents: noRows,
					archivedSubagents: noRows,
					setModel: async () => null,
					moveLocation: async () => null,
					setCompaction: async () => null,
					setMain: async () => null,
					addAgent: async () => null,
					setTools: async () => null,
					archiveAgent: async () => null,
				})),
				{
					serve: (host) =>
						host.serve(Discovery, () => ({ detect }), {
							admit: () => constant(allow({ agent: agent.thing, machine })),
						}),
				},
			],
			answers: (call) => {
				assert.equal(call.method, "makeThing");
				assert.equal(call.params.workspace, session);
				made.push(call.args);
				return create();
			},
			address: `/w/${pi}/${session}`,
			builtIns: ["things", "transcript", "mentions", "preferences", "coding"],
			facets: [{ name: "edikabe.vite", facet: viteWeb }],
		},
		context,
	);
	t.after(() => page.close(context));
	page.render(
		<SessionSideProvider
			value={{
				area: "one",
				open: (target: unknown) => {
					opened.push(target);
				},
			}}
		>
			<Composer
				draft="shop"
				where={where}
				slots={["controls", "below"]}
				send={async () => assert.fail("draft sent")}
			/>
			<PanelSuggestion
				where={{ ...where, conversation: ids.conversation("2") }}
				insert={() => assert.fail()}
				focus={() => assert.fail()}
			/>
		</SessionSideProvider>,
	);
	return { page, current, opened, made, screen: page.screen };
}

test("only the main composer offers the panel; it switches language, retries and opens a stopped local panel once", async (t) => {
	let failed = true;
	const add = Promise.withResolvers<{ thing: ThingId }>();
	const { page, screen, made, opened } = await setup(
		t,
		async () => true,
		async () => {
			if (failed) throw denied("deviceRequired");
			return add.promise;
		},
	);
	const button = await screen.findByRole("button", { name: "Add Vite panel" });
	assert.match(button.getAttribute("aria-description") ?? "", /shop/);
	assert.ok(button.closest("[data-composer-field]"));
	assert.equal(button.getAttribute("type"), "button");
	assert.equal(button.getAttribute("data-hierarchy"), "tertiary");
	assert.equal(button.textContent, "");
	assert.ok(button.querySelector("svg[aria-hidden=true]"));
	assert.equal(document.querySelector("[data-composer-below] button"), null);
	assert.deepEqual(made, []);
	await page.user.hover(button);
	await screen.findByText("Add Vite panel");
	page.behavior.setLanguage("fr");
	await screen.findByText("Ajouter le panneau Vite");
	assert.equal(await screen.findByRole("button", { name: "Ajouter le panneau Vite" }), button);
	assert.match(button.getAttribute("aria-description") ?? "", /Vite détecté/);
	assert.deepEqual(screen.getAllByRole("button", { name: /Vite/ }), [button]);
	await page.user.click(button);
	await screen.findByText("L’accès à cet appareil est requis.");
	assert.ok(!button.matches(":disabled"));
	assert.deepEqual(opened, []);
	failed = false;
	await page.user.dblClick(button);
	assert.equal(made.length, 2);
	assert.equal(button.getAttribute("aria-busy"), "true");
	assert.ok(button.matches(":disabled"));
	assert.deepEqual(made[1], {
		kind: Server.name,
		name: "shop · Vite",
		input: { machine, follow: true, config: { folder: location.folder, lan: false, port: 0 } },
	});
	page.behavior.setThings(session, [agent, panel]);
	await waitFor(() => assert.equal(button.getAttribute("aria-label"), "Ouvrir le panneau Vite"));
	assert.ok(button.matches(":disabled"));
	add.resolve({ thing: panel.thing });
	await waitFor(() => assert.deepEqual(opened, [panel.thing]));
	await page.user.click(button);
	assert.deepEqual(opened, [panel.thing, panel.thing]);
	assert.equal(made.length, 2);
	page.behavior.setLanguage("en");
	assert.equal(await screen.findByRole("button", { name: "Open Vite panel" }), button);
	assert.equal(button.getAttribute("aria-description"), panel.name);
	page.behavior.setFacts(session, { summary: { answeredAt: 2 } });
	assert.equal(await screen.findByRole("button", { name: "Open Vite panel" }), button);
	assert.deepEqual(screen.getAllByRole("button", { name: /Vite/ }), [button]);
	assert.deepEqual(opened, [panel.thing, panel.thing]);
});

test("repeat clicks reuse the creation reply until the panel list catches up; deletion restores Add", async (t) => {
	const { page, screen, made, opened } = await setup(
		t,
		async () => true,
		async () => ({ thing: panel.thing }),
	);
	const add = () => screen.findByRole("button", { name: "Add Vite panel" });
	await page.user.click(await add());
	const open = await screen.findByRole("button", { name: "Open Vite panel" });
	await page.user.click(open);
	assert.deepEqual(opened, [panel.thing, panel.thing]);
	assert.equal(made.length, 1);
	page.behavior.setThings(session, [agent, panel]);
	await waitFor(() => assert.equal(open.getAttribute("aria-description"), panel.name));
	page.behavior.setThings(session, [agent]);
	await add();
	assert.deepEqual(page.errors, []);
});

test("opening needs read, not create; unavailable panels and missing access do not trigger creation", async (t) => {
	const { page, screen, made, opened } = await setup(
		t,
		async () => true,
		async () => assert.fail(),
	);
	page.behavior.setMakes(session, []);
	const last = { ...panel, thing: ids.thing("other", Server) };
	page.behavior.setThings(session, [agent, { ...panel, available: false }, last]);
	const open = await screen.findByRole("button", { name: "Open Vite panel" });
	await page.user.click(open);
	assert.deepEqual(opened, [last.thing]);
	page.behavior.setThings(session, [agent, { ...panel, ticks: [] }]);
	await waitFor(() => assert.ok(!open.isConnected));
	page.behavior.setMakes(session, [Server.name]);
	assert.equal(screen.queryByRole("button", { name: "Add Vite panel" }), null);
	assert.deepEqual(made, []);
	assert.deepEqual(page.errors, []);
});

test("one Vite tab stop, a keyboard tooltip and an intact draft when opening the panel", async (t) => {
	const { page, screen, made, opened } = await setup(
		t,
		async () => true,
		async () => ({ thing: panel.thing }),
	);
	const add = await screen.findByRole("button", { name: "Add Vite panel" });
	const field = add.closest<HTMLElement>("[data-composer-field]");
	assert.ok(field);
	const draft = composerFor(field);
	assert.ok(draft);
	assert.ok(draft.actions.insert("Work in progress"));
	add.focus();
	await screen.findByText("Add Vite panel");
	await page.user.tab();
	assert.ok(!document.activeElement?.getAttribute("aria-label")?.includes("Vite"));
	add.focus();
	await page.user.keyboard("{Enter}");
	await screen.findByRole("button", { name: "Open Vite panel" });
	assert.deepEqual(opened, [panel.thing]);
	assert.equal(composerFor(field)?.actions.getValue().join(""), "Work in progress");
	assert.equal(made.length, 1);
	assert.deepEqual(page.errors, []);
});

test("rechecks a newly scaffolded project, reuses the panel and follows the current folder", async (t) => {
	const probes: string[] = [];
	let vite = false;
	const { page, screen, made, current } = await setup(
		t,
		async (loc) => {
			probes.push(loc.folder);
			return vite;
		},
		async () => assert.fail(),
	);
	const absent = () => assert.ok(!screen.queryByRole("button", { name: "Add Vite panel" }));
	await waitFor(() => assert.ok(probes.length > 0));
	absent();
	vite = true;
	page.behavior.setFacts(session, { summary: { answeredAt: 1 } });
	const find = () => screen.findByRole("button", { name: "Add Vite panel" });
	await find();
	page.behavior.setThings(session, [agent, panel]);
	await screen.findByRole("button", { name: "Open Vite panel" });
	absent();
	page.behavior.setThings(session, [agent]);
	await find();
	page.behavior.setMakes(session, []);
	await waitFor(absent);
	page.behavior.setMakes(session, [Server.name]);
	await find();
	page.behavior.setTicks(machine, ["read"]);
	await waitFor(absent);
	page.behavior.setTicks(machine, ["read", "use"]);
	await find();
	current.set({ machine: ids.thing("ssh", Machine), folder: ids.folder("/remote") });
	await waitFor(absent);
	current.set(location);
	await find();
	assert.ok(!probes.includes("/remote"));
	current.set({ machine, folder: ids.folder("/other") });
	await waitFor(() =>
		assert.match(
			screen.getByRole("button", { name: "Add Vite panel" }).getAttribute("aria-description") ?? "",
			/other/,
		),
	);
	current.set(location);
	await waitFor(() =>
		assert.match(
			screen.getByRole("button", { name: "Add Vite panel" }).getAttribute("aria-description") ?? "",
			/shop/,
		),
	);
	assert.deepEqual(made, []);
});

test("ignore a stale positive on moving and do not navigate after leaving during creation", async (t) => {
	const late = Promise.withResolvers<boolean>();
	const add = Promise.withResolvers<{ thing: ThingId }>();
	const probes: string[] = [];
	const { page, screen, current, opened, made } = await setup(
		t,
		async (loc) => {
			probes.push(loc.folder);
			return loc.folder === location.folder ? late.promise : true;
		},
		() => add.promise,
	);
	await waitFor(() => assert.ok(probes.length > 0));
	current.set({ machine, folder: ids.folder("/new") });
	await waitFor(() => assert.ok(probes.includes("/new")));
	late.resolve(true);
	const button = await screen.findByRole("button", { name: "Add Vite panel" });
	assert.match(button.getAttribute("aria-description") ?? "", /new/);
	await page.user.click(button);
	await waitFor(() => assert.equal(made.length, 1));
	current.set(null);
	await waitFor(() => assert.ok(!button.isConnected));
	add.resolve({ thing: panel.thing });
	current.set(location);
	await screen.findByRole("button", { name: "Add Vite panel" });
	assert.deepEqual(opened, []);
});
